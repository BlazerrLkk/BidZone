from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import login, authenticate, logout
from .forms import RegisterForm, LoginForm, AuctionLotForm
from django.contrib.auth.decorators import login_required
from django.db.models import Count, Q, Sum
from django.http import JsonResponse, HttpResponseForbidden
from decimal import Decimal
from django.utils import timezone
from datetime import timedelta
from django.db.models.functions import TruncDate
from .models import AuctionLot, Bid
# Create your views here.

def register_view(request):
    if request.method == 'POST':
        form = RegisterForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            return redirect('home')
    else:
        form = RegisterForm()
    return render(request, 'auction/register.html', {'form': form})

def login_view(request):
    if request.method == 'POST':
        form = LoginForm(request, data=request.POST)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            return redirect('home')
    else:
        form = LoginForm()
    return render(request, 'auction/login.html', {'form': form})


def logout_view(request):
    logout(request)
    return redirect('login')

def home_view(request):
    dummy_items = [
         {"title": "Ноутбук Lenovo", "price": 12000, "img": "https://via.placeholder.com/200"},
        {"title": "Смартфон Samsung", "price": 8500, "img": "https://via.placeholder.com/200"},
        {"title": "Наушники Sony", "price": 1500, "img": "https://via.placeholder.com/200"},
    ]
    return render(request, 'auction/home.html', {"items": dummy_items})

@login_required
def profile_view(request):
    user = request.user

    my_lots = AuctionLot.objects.filter(
        owner=user,
        end_time__gt=timezone.now()
    ).order_by("-created_at")

    won_lots = AuctionLot.objects.filter(
        winner=user
    ).order_by("-end_time")

    return render(request, 'auction/profile.html', {
        "user_obj": user,
        "my_lots": my_lots,
        "won_lots": won_lots,
    })

@login_required
def delete_lot_api(request, lot_id):
    if request.method != "POST":
        return JsonResponse({"error": "POST required"}, status=400)

    lot = get_object_or_404(AuctionLot, id=lot_id, owner=request.user)
    lot.delete()

    return JsonResponse({"success": True})

def lots_view(request):
    selected = request.GET.getlist('category')
    selected = [c for c in selected if c]

    price_min = request.GET.get('price_min')
    price_max = request.GET.get('price_max')

    lots = AuctionLot.objects.all().prefetch_related('bids')

    now = timezone.now()
    for lot in lots:
        if lot.end_time <= now and lot.winner is None and lot.bids.exists():
            highest_bid = lot.bids.order_by('-amount', '-timestamp').first()
            lot.winner = highest_bid.user
            lot.save(update_fields=['winner_id'])

    if selected:
        lots = lots.filter(category__in=selected)

    filtered_lots = []
    for lot in lots:
        price = float(lot.current_price)
        if price_min and price < float(price_min):
            continue
        if price_max and price > float(price_max):
            continue
        filtered_lots.append(lot)

    category_counts = (
        AuctionLot.objects.values('category')
        .annotate(count=Count('id'))
    )
    counts = {c['category']: c['count'] for c in category_counts}

    categories = [
        {
            'code': code,
            'name': name,
            'count': counts.get(code, 0),
        }
        for code, name in AuctionLot.CATEGORY_CHOICES
    ]

    total_count = len(filtered_lots)
    total_price = sum(float(lot.current_price) for lot in filtered_lots)

    now = timezone.now()
    day_ago = now - timedelta(hours=24)
    recently_won_lots = (
        AuctionLot.objects
        .filter(end_time__lte=now, end_time__gte=day_ago, winner__isnull=False)
        .select_related('winner')
        .order_by('-end_time')
    )

    won_lots = (
        AuctionLot.objects
        .filter(winner=request.user)
        .order_by('-end_time')
    )

    return render(request, 'auction/auction.html', {
        'lots': filtered_lots,
        'categories': categories,
        'selected': selected,
        'total_count': total_count,
        'total_price': total_price,
        'recently_won_lots': recently_won_lots,
        'won_lots': won_lots,
    })


@login_required
def create_lot_view(request):
    if request.method == 'POST':
        form = AuctionLotForm(request.POST, request.FILES)
        if form.is_valid():
            lot = form.save(commit=False)
            lot.owner = request.user
            lot.save()
            return redirect('lots')
    else:
        form = AuctionLotForm()
    return render(request, 'auction/create_lot.html', {'form': form})

@login_required
def lot_detail_view(request, lot_id):
    lot = get_object_or_404(AuctionLot, id=lot_id)
    bids = lot.bids.select_related('user').all()[:20]

    is_owner = (lot.owner == request.user)
    time_now = timezone.now()
    is_ended = time_now >= lot.end_time

    return render(request, 'auction/lot_detail.html', {
        'lot': lot,
        'bids': bids,
        'is_owner': is_owner,
        'is_ended': is_ended,
    })


@login_required
def place_bid_api(request, lot_id):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    lot = get_object_or_404(AuctionLot, id=lot_id)
    amount_raw = request.POST.get('amount') or request.body.decode('utf-8')
    try:
        amount = Decimal(amount_raw)
    except Exception:
        return JsonResponse({'error': 'Invalid amount'}, status=400)

    if timezone.now() >= lot.end_time:
        if not lot.winner:
            last = lot.bids.order_by('-amount', '-timestamp').first()
            if last:
                lot.winner = last.user
                lot.save()
        return JsonResponse({'error': 'Auction ended'}, status=400)

    current = lot.current_price
    if amount <= current:
        return JsonResponse({'error': 'Bid too low', 'current': str(current)}, status=400)

    bid = Bid.objects.create(lot=lot, user=request.user, amount=amount)
    return JsonResponse({
        'ok': True,
        'username': request.user.username,
        'amount': str(bid.amount),
        'timestamp': bid.timestamp.isoformat(),
    })

def analytics_view(request):
    user = request.user
    now = timezone.now()

    bids = Bid.objects.filter(user=user).select_related("lot")

    won_bids = bids.filter(lot__winner=user)
    lost_bids = bids.filter(lot__end_time__lte=now).exclude(lot__winner=user)

    won_count = won_bids.count()
    lost_count = lost_bids.count()
    total_finished = won_count + lost_count

    winrate = round((won_count / total_finished) * 100, 1) if total_finished else 0

    total_bid_amount = float(bids.aggregate(total=Sum("amount"))["total"] or 0)

    last_7_days = now - timedelta(days=7)
    daily_spending = (
        bids.filter(timestamp__gte=last_7_days)
            .annotate(day=TruncDate("timestamp"))
            .values("day")
            .annotate(total=Sum("amount"))
            .order_by("day")
    )

    chart_labels = [x["day"].strftime("%d.%m") for x in daily_spending]
    chart_values = [float(x["total"]) for x in daily_spending]

    return render(request, "auction/analytics.html", {
        "bids": bids,
        "won_count": won_count,
        "lost_count": lost_count,
        "winrate": winrate,
        "total_bid_amount": total_bid_amount,

        "chart_labels": chart_labels,
        "chart_values": chart_values,
    })