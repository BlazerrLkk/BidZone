
from django import forms
from django.contrib.auth.forms import UserCreationForm, AuthenticationForm
from .models import CustomUser, AuctionLot

class RegisterForm(UserCreationForm):
    email = forms.EmailField(required=True)

    class Meta:
        model = CustomUser
        fields = ['username', 'email', 'password1', 'password2']

    def __init__(self, *args, **kwargs):
        super(RegisterForm, self).__init__(*args, **kwargs)
        self.fields['username'].widget.attrs.update({'placeholder': "Ім'я користувача", 'class': 'input-field'})
        self.fields['email'].widget.attrs.update({'placeholder': 'Електронна пошта', 'class': 'input-field'})
        self.fields['password1'].widget.attrs.update({'placeholder': 'Пароль', 'class': 'input-field'})
        self.fields['password2'].widget.attrs.update({'placeholder': 'Підтвердіть пароль', 'class': 'input-field'})

class LoginForm(AuthenticationForm):
    username = forms.CharField(label="Ім'я користувача")
    password = forms.CharField(widget=forms.PasswordInput, label="Пароль")
    def __init__(self, *args, **kwargs):
        super(LoginForm, self).__init__(*args, **kwargs)
        self.fields['username'].widget.attrs.update({'placeholder': "Ім'я користувача", 'class': 'input-field'})
        self.fields['password'].widget.attrs.update({'placeholder': 'Пароль', 'class': 'input-field'})

class AuctionLotForm(forms.ModelForm):
    class Meta:
        model = AuctionLot
        fields = ['title', 'description', 'starting_price', 'category', 'end_time', 'image']
        widgets = {
            'end_time': forms.DateTimeInput(attrs={'type': 'datetime-local'}),
        }        