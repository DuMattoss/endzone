import json

from django.http import HttpResponse, JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import csrf_exempt

from .models import Time


CAMPOS_OBRIGATORIOS = ["nome", "sigla", "cidade", "conferencia", "divisao", "ano_fundacao", "estadio"]
CONFERENCIAS = ["AFC", "NFC"]
DIVISOES = ["Leste", "Norte", "Sul", "Oeste"]


def time_para_dict(time):
    return {
        "id": time.id,
        "nome": time.nome,
        "sigla": time.sigla,
        "cidade": time.cidade,
        "conferencia": time.conferencia,
        "divisao": time.divisao,
        "ano_fundacao": time.ano_fundacao,
        "estadio": time.estadio,
        "titulos_super_bowl": time.titulos_super_bowl,
        "escudo": time.escudo,
        "favorito": time.favorito,
    }


def validar(dados):
    """Confere os valores enviados. Devolve uma mensagem de erro ou None."""
    if "conferencia" in dados and dados["conferencia"] not in CONFERENCIAS:
        return "A conferência deve ser AFC ou NFC."
    if "divisao" in dados and dados["divisao"] not in DIVISOES:
        return "A divisão deve ser Leste, Norte, Sul ou Oeste."
    for campo in ["ano_fundacao", "titulos_super_bowl"]:
        if campo in dados:
            valor = dados[campo]
            if isinstance(valor, bool) or not isinstance(valor, int) or valor < 0:
                return f"O campo {campo} deve ser um número inteiro positivo."
    if "sigla" in dados and len(str(dados["sigla"])) > 3:
        return "A sigla deve ter no máximo 3 letras."
    if "favorito" in dados and not isinstance(dados["favorito"], bool):
        return "O campo favorito deve ser true ou false."
    return None


@csrf_exempt
def times(request):
    if request.method == "GET":
        consulta = Time.objects.all().order_by("conferencia", "divisao", "nome")

        # Filtros opcionais: /api/times/?conferencia=AFC&divisao=Norte
        conferencia = request.GET.get("conferencia")
        divisao = request.GET.get("divisao")
        if conferencia:
            consulta = consulta.filter(conferencia=conferencia)
        if divisao:
            consulta = consulta.filter(divisao=divisao)

        lista = []
        for time in consulta:
            lista.append(time_para_dict(time))
        return JsonResponse({"times": lista})

    if request.method == "POST":
        try:
            dados = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({"erro": "JSON inválido."}, status=400)

        for campo in CAMPOS_OBRIGATORIOS:
            if dados.get(campo) in (None, ""):
                return JsonResponse(
                    {"erro": f"O campo {campo} é obrigatório."}, status=400
                )

        erro = validar(dados)
        if erro:
            return JsonResponse({"erro": erro}, status=400)

        sigla = dados["sigla"].upper()
        if Time.objects.filter(sigla=sigla).exists():
            return JsonResponse({"erro": f"Já existe um time com a sigla {sigla}."}, status=400)

        time = Time.objects.create(
            nome=dados["nome"],
            sigla=sigla,
            cidade=dados["cidade"],
            conferencia=dados["conferencia"],
            divisao=dados["divisao"],
            ano_fundacao=dados["ano_fundacao"],
            estadio=dados["estadio"],
            titulos_super_bowl=dados.get("titulos_super_bowl", 0),
            escudo=dados.get("escudo", ""),
        )
        return JsonResponse(time_para_dict(time), status=201)

    return JsonResponse({"erro": "Método não permitido."}, status=405)


@csrf_exempt
def time_detalhe(request, id):
    try:
        time = Time.objects.get(id=id)
    except Time.DoesNotExist:
        return JsonResponse({"erro": "Time não encontrado."}, status=404)

    if request.method == "GET":
        return JsonResponse(time_para_dict(time))

    if request.method == "PUT":
        try:
            dados = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({"erro": "JSON inválido."}, status=400)

        for campo in CAMPOS_OBRIGATORIOS:
            if campo in dados and dados[campo] in (None, ""):
                return JsonResponse(
                    {"erro": f"O campo {campo} não pode ficar vazio."}, status=400
                )

        erro = validar(dados)
        if erro:
            return JsonResponse({"erro": erro}, status=400)

        if "sigla" in dados:
            sigla = dados["sigla"].upper()
            if Time.objects.filter(sigla=sigla).exclude(id=time.id).exists():
                return JsonResponse({"erro": f"Já existe um time com a sigla {sigla}."}, status=400)
            time.sigla = sigla

        time.nome = dados.get("nome", time.nome)
        time.cidade = dados.get("cidade", time.cidade)
        time.conferencia = dados.get("conferencia", time.conferencia)
        time.divisao = dados.get("divisao", time.divisao)
        time.ano_fundacao = dados.get("ano_fundacao", time.ano_fundacao)
        time.estadio = dados.get("estadio", time.estadio)
        time.titulos_super_bowl = dados.get("titulos_super_bowl", time.titulos_super_bowl)
        time.escudo = dados.get("escudo", time.escudo)
        time.favorito = dados.get("favorito", time.favorito)
        time.save()
        return JsonResponse(time_para_dict(time))

    if request.method == "DELETE":
        time.delete()
        return HttpResponse(status=204)

    return JsonResponse({"erro": "Método não permitido."}, status=405)


def pagina(request):
    return render(request, "times/index.html")
