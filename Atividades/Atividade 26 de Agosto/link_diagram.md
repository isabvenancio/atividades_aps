# Diagrama de casos de uso do VazaApp

[Abrir o diagrama geral](diagrama_casos_de_uso.svg) · [Consultar as fichas dos 35 casos de uso](casos_de_uso_corrigido.pdf)

O serviço de e-mail participa da recuperação de acesso (UC-004). O encerramento de sessão (UC-003) é compartilhado entre Usuário e Administrador. Solicitar uma nova sugestão (UC-018) inclui a geração de uma sugestão personalizada (UC-017).

<details>
<summary>Modelo editável em Mermaid</summary>

O código abaixo contém os mesmos atores, objetivos e relações do SVG. Pode ser aberto em um editor com suporte a Mermaid 12.2. A disposição dos elementos depende do renderizador.

```text
---
config:
  theme: neutral
  look: classic
  htmlLabels: false
  themeCSS: |
    .usecase-ellipse .label text { text-anchor: middle !important; }
    .usecase-ellipse ellipse { fill: #fff !important; stroke: #354459 !important; }
    .usecase-actor path { stroke: #263443 !important; stroke-width: 1.8px !important; fill: #fff !important; }
    .relationship { stroke: #465869 !important; }
    marker[id$="_usecase-pointEnd"] path {
      d: path("M 0 0 L 10 5 L 0 10");
      fill: none !important;
      stroke: #28303b !important;
      stroke-width: 1.3px !important;
    }
  themeVariables:
    fontFamily: Arial, sans-serif
    fontSize: 16px
---
usecase-beta
direction LR
accTitle: Casos de uso do VazaApp
accDescr: Trinta e cinco casos de uso. Visitante, Usuário e Administrador iniciam operações. O serviço de e-mail apoia a recuperação de acesso. Solicitar nova sugestão inclui Gerar sugestão personalizada.

actor Visitante
actor Usuario("Usuário")
actor Administrador
actor Email("Serviço de e-mail")

systemBoundary VazaApp
  UC001("UC-001 Cadastrar conta")
  UC002("UC-002 Autenticar usuário")
  UC003("UC-003 Encerrar sessão")
  UC004("UC-004 Recuperar acesso")
  UC005("UC-005 Alterar dados da conta")
  UC006("UC-006 Excluir conta")
  UC007("UC-007 Consultar perfil de contexto")
  UC008("UC-008 Atualizar perfil de contexto")
  UC009("UC-009 Cadastrar destinatário")
  UC010("UC-010 Consultar destinatários")
  UC011("UC-011 Atualizar destinatário")
  UC012("UC-012 Excluir destinatário")
  UC013("UC-013 Criar pedido de desculpa")
  UC014("UC-014 Consultar pedidos")
  UC015("UC-015 Atualizar pedido em rascunho")
  UC016("UC-016 Excluir pedido")
  UC017("UC-017 Gerar sugestão personalizada")
  UC018("UC-018 Solicitar nova sugestão")
  UC019("UC-019 Consultar histórico de sugestões")
  UC020("UC-020 Copiar sugestão")
  UC021("UC-021 Favoritar sugestão")
  UC022("UC-022 Consultar favoritos")
  UC023("UC-023 Remover sugestão dos favoritos")
  UC024("UC-024 Avaliar sugestão")
  UC025("UC-025 Atualizar avaliação")
  UC026("UC-026 Excluir avaliação")
  UC027("UC-027 Cadastrar categoria")
  UC028("UC-028 Consultar categorias")
  UC029("UC-029 Atualizar categoria")
  UC030("UC-030 Desativar categoria")
  UC031("UC-031 Cadastrar modelo de desculpa")
  UC032("UC-032 Consultar modelos de desculpa")
  UC033("UC-033 Atualizar modelo de desculpa")
  UC034("UC-034 Desativar modelo de desculpa")
  UC035("UC-035 Consultar avaliações recebidas")
end

Visitante -- UC001
Visitante -- UC002
Visitante -- UC004
UC004 -- Email

Usuario -- UC003
Usuario -- UC005
Usuario -- UC006
Usuario -- UC007
Usuario -- UC008
Usuario -- UC009
Usuario -- UC010
Usuario -- UC011
Usuario -- UC012
Usuario -- UC013
Usuario -- UC014
Usuario -- UC015
Usuario -- UC016
Usuario -- UC017
Usuario -- UC018
Usuario -- UC019
Usuario -- UC020
Usuario -- UC021
Usuario -- UC022
Usuario -- UC023
Usuario -- UC024
Usuario -- UC025
Usuario -- UC026

Administrador -- UC003
Administrador -- UC027
Administrador -- UC028
Administrador -- UC029
Administrador -- UC030
Administrador -- UC031
Administrador -- UC032
Administrador -- UC033
Administrador -- UC034
Administrador -- UC035

UC018 ..> : include UC017
```

</details>
