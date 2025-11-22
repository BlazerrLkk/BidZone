from django.db import models
from django.contrib.auth.models import AbstractUser
from decimal import Decimal

class CustomUser(AbstractUser):
    bio = models.TextField(blank=True, null=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)

    def __str__(self):
        return self.username


class AuctionLot(models.Model):
    CATEGORY_CHOICES = [
        ('electronics', 'Електроніка'),
        ('fashion', 'Мода'),
        ('antique', 'Антикваріат'),
        ('art', 'Мистецтво'),
        ('sport', 'Спорт'),
        ('other', 'Інше'),
    ]

    title = models.CharField(max_length=255, verbose_name="Назва лоту")
    description = models.TextField(verbose_name="Опис лоту")
    starting_price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Початкова ціна")
    image = models.ImageField(upload_to='lots/', verbose_name="Фото")
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='other', verbose_name="Категорія")
    end_time = models.DateTimeField(verbose_name="Дата завершення аукціону")
    created_at = models.DateTimeField(auto_now_add=True)
    owner = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='lots')

    winner = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='won_lots')  # заполнится по завершении

    def __str__(self):
        return self.title

    @property
    def current_price(self):
        latest = self.bids.order_by('-amount', '-timestamp').first()
        if latest:
            return latest.amount
        return self.starting_price

    @property
    def bids_count(self):
        return self.bids.count()


class Bid(models.Model):
    lot = models.ForeignKey(AuctionLot, on_delete=models.CASCADE, related_name='bids')
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='bids')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.user.username} - {self.amount}₴ ({self.lot.title})"

