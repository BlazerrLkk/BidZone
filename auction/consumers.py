# auction/consumers.py
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from asgiref.sync import sync_to_async
from decimal import Decimal
from django.utils import timezone
from .models import AuctionLot, Bid

class BidConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.lot_id = self.scope['url_route']['kwargs']['lot_id']
        self.room_group_name = f'lot_{self.lot_id}'

        if not self.scope['user'].is_authenticated:
            await self.close()
            return

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

        lot_data = await self.get_lot_snapshot()
        await self.send(text_data=json.dumps({
            'type': 'init',
            'lot': lot_data,
        }))

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def receive(self, text_data):
        user = self.scope['user']

        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Невірний формат повідомлення'
            }))
            return

        action = data.get('action')
        if action != 'place_bid':
            return

        amount_raw = data.get('amount')

        from decimal import Decimal, InvalidOperation
        try:
            amount_str = str(amount_raw).strip()
            if not amount_str:
                raise InvalidOperation("Порожнє значення")
            amount = Decimal(amount_str)
        except (InvalidOperation, ValueError, TypeError):
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Невірна сума ставки (має бути число, напр. 100.00)'
            }))
            return

        result = await self.try_place_bid(user, amount)

        if result.get('ok'):
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'broadcast_new_bid',
                    'username': result['username'],
                    'amount': str(result['amount']),
                    'timestamp': result['timestamp'],
                }
            )
        else:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': result.get('message', 'Помилка ставки'),
                'current': str(result.get('current')) if result.get('current') is not None else None
            }))

    async def broadcast_new_bid(self, event):
        await self.send(text_data=json.dumps({
            'type': 'new_bid',
            'username': event['username'],
            'amount': event['amount'],
            'timestamp': event['timestamp'],
        }))

    async def auction_ended(self, event):
        await self.send(text_data=json.dumps({
            'type': 'auction_ended',
            'winner': event.get('winner'),
            'amount': event.get('amount'),
        }))

    @sync_to_async
    def get_lot_snapshot(self):
        lot = AuctionLot.objects.select_related('owner', 'winner').prefetch_related('bids__user').get(id=self.lot_id)
        last_bids = lot.bids.select_related('user').all()[:20]
        bids_list = [{
            'username': b.user.username,
            'amount': str(b.amount),
            'timestamp': b.timestamp.isoformat()
        } for b in last_bids]
        return {
            'id': lot.id,
            'title': lot.title,
            'current_price': str(lot.current_price),
            'starting_price': str(lot.starting_price),
            'end_time': lot.end_time.isoformat(),
            'bids': bids_list,
            'winner': lot.winner.username if lot.winner else None,
        }

    @sync_to_async
    def try_place_bid(self, user, amount):
        lot = AuctionLot.objects.select_for_update().get(id=self.lot_id)

        now = timezone.now()
        if now >= lot.end_time:
            last = lot.bids.order_by('-amount', '-timestamp').first()
            if last and not lot.winner:
                lot.winner = last.user
                lot.save()
            return {'ok': False, 'message': 'Аукціон завершено', 'current': lot.current_price}

        current = lot.current_price
        if amount <= current:
            return {'ok': False, 'message': 'Ставка занадто мала', 'current': current}

        bid = Bid.objects.create(lot=lot, user=user, amount=amount)


        return {'ok': True, 'username': user.username, 'amount': amount, 'timestamp': bid.timestamp.isoformat()}
