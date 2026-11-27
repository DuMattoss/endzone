from django.contrib import admin

from .models import Time


@admin.register(Time)
class TimeAdmin(admin.ModelAdmin):
    list_display = ["nome", "sigla", "conferencia", "divisao", "titulos_super_bowl", "favorito"]
    list_filter = ["conferencia", "divisao"]
    search_fields = ["nome", "sigla", "cidade"]
