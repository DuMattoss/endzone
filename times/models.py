from django.db import models


class Time(models.Model):
    CONFERENCIAS = [
        ("AFC", "AFC"),
        ("NFC", "NFC"),
    ]
    DIVISOES = [
        ("Leste", "Leste"),
        ("Norte", "Norte"),
        ("Sul", "Sul"),
        ("Oeste", "Oeste"),
    ]

    nome = models.CharField(max_length=100)
    sigla = models.CharField(max_length=3, unique=True)
    cidade = models.CharField(max_length=100)
    conferencia = models.CharField(max_length=3, choices=CONFERENCIAS)
    divisao = models.CharField(max_length=5, choices=DIVISOES)
    ano_fundacao = models.IntegerField()
    estadio = models.CharField(max_length=100)
    titulos_super_bowl = models.IntegerField(default=0)
    escudo = models.URLField(blank=True)
    favorito = models.BooleanField(default=False)

    def __str__(self):
        return self.nome
