---
layout: post
title: "BGP in a Box, Parte 1 - Fundamentos, história e arquitetura"
subtitle: "Dos três guardanapos de 1989 ao MP-BGP Dual-Stack: como a internet se interconecta e o plano da nossa rede simulada"
author:
  - "Eduardo N. S. R."
date: 2026-11-27 10:00:00 GMT-3
ref_id: bgp-in-a-box-fundamentos
permalink: /posts/bgp-in-a-box-fundamentos/
category: Tutoriais
tags: [Redes, BGP, Linux, IPv6, Arquitetura, draft]
published: false
---

<!-- WIREFRAME (Parte 1 de 3): Introdução curta (2 a 3 parágrafos), sem footnotes no 1º parágrafo.
     Gancho: a internet não é uma nuvem mágica, é um grafo de Sistemas Autônomos (AS) trocando rotas via BGP na porta TCP 179.
     Objetivo desta Parte 1: entender a história, a economia de interconexão e a mecânica interna do BGP/MP-BGP para desenhar a arquitetura Dual-Stack do nosso laboratório fechado. -->

> [!NOTE] Escopo do rascunho e repositório parceiro
> Este arquivo é o wireframe da **Parte 1** da série **BGP in a Box** (3 tutoriais independentes). Todo o código do laboratório (scripts OVS/Libvirt, `cloud-init`, configurações de FRR, BIRD e ExaBGP, além dos diagramas) fica no repositório parceiro [vndmtrx/bgp-in-a-box](https://github.com/vndmtrx/bgp-in-a-box).

{% include toc.html %}

## O que é o BGP e por que a internet depende dele

### Sistemas Autônomos e o papel do ASN

<!-- Desenvolver:
     - A internet não é uma rede única: é uma "rede de redes" (inter-redes) operada por milhares de organizações independentes (provedores, universidades, governos, big techs).
     - Conceito de Sistema Autônomo (AS / ASN): uma rede (ou conjunto de redes) sob uma única política de roteamento e administração.
     - Faixas de ASNs públicos vs. privados (16 bits: 64512-65534, RFC 6996, e 32 bits). -->

### IGP versus EGP e o modelo Path-Vector

<!-- Desenvolver:
     - Diferença entre IGP (Interior Gateway Protocol: OSPF, IS-IS, RIP - roteia dentro de um AS focando em menor custo/distância) e EGP (Exterior Gateway Protocol: BGP - roteia entre ASs focando em política comercial e técnica).
     - Por que o BGP é um protocolo Path-Vector (vetor de caminho) e não Link-State ou Distance-Vector puro: como o AS_PATH evita loops em escala planetária. -->

## Breve história do BGP e dos três guardanapos de 1989

<!-- Desenvolver:
     - Antes do BGP: ARPANET, NSFNET e o antigo EGP (RFC 827 / RFC 904), que assumia uma topologia em árvore (sem loops) com um backbone central único.
     - O problema: quando a internet começou a crescer em malha (múltiplas conexões entre redes), o EGP não aguentou.
     - Junho de 1989 (IETF em Austin): Kirk Lougheed e Yakov Rekhter rascunharam o BGP no verso de três guardanapos de papel sujos de ketchup ("Three-Napkin Protocol"), publicado na RFC 1105.
     - Evolução rápida: BGP-1 (1989) -> BGP-2 (1990) -> BGP-3 (1991) -> BGP-4 (1994, RFC 1654 / depois RFC 4271 em 2006), trazendo suporte a CIDR (Classless Inter-Domain Routing) para frear a explosão da tabela de rotas e o esgotamento do IPv4. -->

## Como o BGP estruturou a internet moderna

### Hierarquia Tier 1, Tier 2 e Tier 3

<!-- Desenvolver:
     - Topologia real da internet: hierarquia frouxa de Tier 1 (trânsito livre entre si, sem pagar trânsito a ninguém), Tier 2 (compram trânsito de Tier 1 e fazem peering) e Tier 3 (ISPs locais/acesso). -->

### Trânsito, Peering e Pontos de Troca de Tráfego

<!-- Desenvolver:
     - Relações econômicas que viram regras de roteamento: Trânsito (cliente paga ao provedor para alcançar o mundo todo) vs. Peering (troca direta de tráfego entre dois ASs, geralmente sem custo) vs. IXP/PTT (ex.: IX.br, o maior ponto de troca de tráfego do mundo em participantes, com Route Servers simplificando sessões N-para-N sem adicionar o próprio ASN no AS_PATH). -->

### A regra valley-free e a herança de confiança cega

<!-- Desenvolver:
     - Regra valley-free (sem vale): por que um AS cliente não deve re-anunciar rotas de um provedor de trânsito para outro (gancho para a Parte 3: Route Leak).
     - O modelo de confiança original da década de 1980/90: por que o BGP aceitava qualquer anúncio por padrão e como filtros manuais, IRR e RPKI surgiram décadas depois para tapar esse buraco (gancho para a Parte 3: Prefix Hijack e bogons). -->

## Como o BGP funciona por dentro

### Transporte TCP, mensagens e máquina de estados

<!-- Desenvolver:
     - Transporte: roda sobre TCP porta 179 (diferente do OSPF que usa IP direto), herdando confiabilidade e controle de fluxo do TCP.
     - As 4 mensagens do protocolo: OPEN, KEEPALIVE, UPDATE (anúncio + withdrawal) e NOTIFICATION (erro/encerramento).
     - Máquina de estados resumida (Idle -> Connect -> Active -> OpenSent -> OpenConfirm -> Established) e por que "Active" no show ip bgp summary é sinal de problema, não de sucesso. -->

### eBGP, iBGP e a necessidade do next-hop-self

<!-- Desenvolver:
     - Diferença entre eBGP (entre ASs diferentes, TTL padrão 1) e iBGP (dentro do mesmo AS).
     - Regra de split-horizon no iBGP (rotas aprendidas por iBGP não são repassadas a outros peers iBGP) e por que precisamos de next-hop-self nos roteadores de borda (rtr-1a/1b e rtr-2a/2b). -->

### Path Attributes, melhor caminho e Longest Prefix Match

<!-- Desenvolver:
     - Atributos de caminho (Path Attributes) e o algoritmo de decisão do BGP (ordem simplificada): Weight (local) -> LOCAL_PREF -> AS_PATH mais curto -> Origin -> MED -> eBGP sobre iBGP -> menor Router-ID.
     - Longest Prefix Match (máscara mais específica sempre vence na tabela de encaminhamento): o gancho técnico que explica por que o /25 (e o /49 em IPv6) sequestram o tráfego do AS 1 na Parte 3. -->

### MP-BGP e o suporte a Dual-Stack IPv4 e IPv6

<!-- Desenvolver:
     - Multiprotocol BGP (RFC 4760): como o mesmo protocolo carrega IPv4 e IPv6 (address-family ipv6 unicast no FRR, canal ipv6 no BIRD).
     - Detalhe prático: o Router-ID continua sendo um número de 32 bits em formato IPv4 mesmo em redes IPv6.
     - Padrões de endereçamento no lab: /31 (RFC 3021) e /127 (RFC 6164) nos enlaces P2P; corte mínimo de /24 (IPv4) e /48 (IPv6) nos filtros. -->

## Por que um laboratório fechado de BGP

<!-- Desenvolver:
     - Por que BGP costuma parecer caixa-preta (ninguém pode sair testando em ASN real de produção).
     - Por que misturar FRR, BIRD e ExaBGP no mesmo lab: provar que BGP é um protocolo aberto e agnóstico à implementação. -->

## A arquitetura da nossa internet simulada

<!-- Desenvolver:
     - Explicar a topologia geral: 2 redes ponta-a-ponta (AS 1 e AS 2 com iBGP simétrico), 2 ASs de trânsito intermediários (AS 3 e AS 4) em malha redundante, 1 IXP com Route Server (AS 65099) em link lento de backup (1 Mbps) e 1 AS atacante (AS 5 / 65432) para testes de segurança.
     - Explicar por que usamos faixas oficiais de laboratório/documentação: RFC 2544 (198.18.0.0/15), RFC 3849 (2001:db8::/32) e RFC 5737 (192.0.2.0/24), mantendo RFC 1918 (10/8, 172.16/12, 192.168/16) e ULA (fc00::/7) bloqueados como bogons. -->

<svg class="bgp-topology-svg" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" role="img" aria-label="BGP-in-a-Box: Topologia Dual-Stack IPv4 e IPv6" viewBox="0 0 1140 612" style="display:block;width:100%;max-width:100%;height:auto;background:transparent;" preserveAspectRatio="xMidYMid meet">
  <defs>
    <style>
      .bgp-topology-svg {
        --bgp-fg: #212529;
        --bgp-muted: #495057;
        --bgp-line: #6c757d;
        --bgp-cluster-bg: #f8f9fa;
        --bgp-cluster-border: #adb5bd;
        --bgp-as1-bg: #e6f4f6;
        --bgp-as1-border: #007a8a;
        --bgp-lan-a-bg: #f2f9fa;
        --bgp-as2-bg: #edf5e6;
        --bgp-as2-border: #46851b;
        --bgp-lan-b-bg: #f5faf0;
        --bgp-transit-bg: #fdf3e7;
        --bgp-transit-border: #c8551b;
        --bgp-ix-bg: #f3eefb;
        --bgp-ix-border: #7048c4;
        --bgp-atk-bg: #fcebef;
        --bgp-atk-border: #d62850;
      }
      @media (prefers-color-scheme: dark) {
        .bgp-topology-svg {
          --bgp-fg: #f8f8f2;
          --bgp-muted: #c2bfab;
          --bgp-line: #88846f;
          --bgp-cluster-bg: #1e1f1c;
          --bgp-cluster-border: #55574b;
          --bgp-as1-bg: #1f3338;
          --bgp-as1-border: #66d9ef;
          --bgp-lan-a-bg: #232d30;
          --bgp-as2-bg: #29331f;
          --bgp-as2-border: #a6e22e;
          --bgp-lan-b-bg: #262e20;
          --bgp-transit-bg: #382c1e;
          --bgp-transit-border: #fd971f;
          --bgp-ix-bg: #2f263b;
          --bgp-ix-border: #ae81ff;
          --bgp-atk-bg: #3b1e28;
          --bgp-atk-border: #f92672;
        }
      }
      [data-theme="dark"] .bgp-topology-svg {
        --bgp-fg: #f8f8f2;
        --bgp-muted: #c2bfab;
        --bgp-line: #88846f;
        --bgp-cluster-bg: #1e1f1c;
        --bgp-cluster-border: #55574b;
        --bgp-as1-bg: #1f3338;
        --bgp-as1-border: #66d9ef;
        --bgp-lan-a-bg: #232d30;
        --bgp-as2-bg: #29331f;
        --bgp-as2-border: #a6e22e;
        --bgp-lan-b-bg: #262e20;
        --bgp-transit-bg: #382c1e;
        --bgp-transit-border: #fd971f;
        --bgp-ix-bg: #2f263b;
        --bgp-ix-border: #ae81ff;
        --bgp-atk-bg: #3b1e28;
        --bgp-atk-border: #f92672;
      }
      [data-theme="light"] .bgp-topology-svg {
        --bgp-fg: #212529;
        --bgp-muted: #495057;
        --bgp-line: #6c757d;
        --bgp-cluster-bg: #f8f9fa;
        --bgp-cluster-border: #adb5bd;
        --bgp-as1-bg: #e6f4f6;
        --bgp-as1-border: #007a8a;
        --bgp-lan-a-bg: #f2f9fa;
        --bgp-as2-bg: #edf5e6;
        --bgp-as2-border: #46851b;
        --bgp-lan-b-bg: #f5faf0;
        --bgp-transit-bg: #fdf3e7;
        --bgp-transit-border: #c8551b;
        --bgp-ix-bg: #f3eefb;
        --bgp-ix-border: #7048c4;
        --bgp-atk-bg: #fcebef;
        --bgp-atk-border: #d62850;
      }
      .bgp-topology-svg .t-heading { fill: var(--bgp-fg); font-family: 'Source Serif 4', Georgia, serif; font-weight: 700; }
      .bgp-topology-svg .t-mono { fill: var(--bgp-fg); font-family: 'Source Code Pro', ui-monospace, SFMono-Regular, Menlo, monospace; }
      .bgp-topology-svg .t-edge { fill: var(--bgp-fg); font-family: 'Source Code Pro', ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 600; }
      .bgp-topology-svg .cluster-shape { fill: var(--bgp-cluster-bg); stroke: var(--bgp-cluster-border); stroke-width: 1.5; }
      .bgp-topology-svg .box-as1 { fill: var(--bgp-as1-bg); stroke: var(--bgp-as1-border); stroke-width: 1.3; }
      .bgp-topology-svg .box-lan-a { fill: var(--bgp-lan-a-bg); stroke: var(--bgp-as1-border); stroke-width: 1.1; }
      .bgp-topology-svg .box-as2 { fill: var(--bgp-as2-bg); stroke: var(--bgp-as2-border); stroke-width: 1.3; }
      .bgp-topology-svg .box-lan-b { fill: var(--bgp-lan-b-bg); stroke: var(--bgp-as2-border); stroke-width: 1.1; }
      .bgp-topology-svg .box-transit { fill: var(--bgp-transit-bg); stroke: var(--bgp-transit-border); stroke-width: 1.3; }
      .bgp-topology-svg .box-ix { fill: var(--bgp-ix-bg); stroke: var(--bgp-ix-border); stroke-width: 1.3; }
      .bgp-topology-svg .box-atk { fill: var(--bgp-atk-bg); stroke: var(--bgp-atk-border); stroke-width: 1.3; }
      .bgp-topology-svg .edge { stroke: var(--bgp-line); stroke-width: 1.5; fill: none; }
      .bgp-topology-svg .edge-dashed { stroke: var(--bgp-ix-border); stroke-width: 1.5; stroke-dasharray: 7,5; fill: none; }
    </style>
  </defs>
  <g>
    <g class="cluster" id="ent0002">
      <path d="M12,148 L670,148 A4,4 0 0 1 673,150.5 L680,172 L1128,172 A6,6 0 0 1 1134,178 L1134,472 A6,6 0 0 1 1128,478 L12,478 A6,6 0 0 1 6,472 L6,154 A6,6 0 0 1 12,148" class="cluster-shape"/>
      <line x1="6" y1="172" x2="680" y2="172" class="cluster-shape"/>
      <text x="16" y="164.5" font-size="14.5" class="t-heading">Internet Simulada (Dual-Stack) - IPv4: 198.18.0.0/15 | IPv6: 2001:db8::/32</text>
    </g>
    <g class="entity" id="ent0003">
      <rect x="22" y="274" width="304" height="98" class="box-as1" rx="6" ry="6"/>
      <text x="174" y="296" font-size="15.5" class="t-heading" text-anchor="middle">AS 1 (65001)</text>
      <text x="174" y="315" font-size="12" class="t-mono" text-anchor="middle">198.18.1.0/24 | 2001:db8:1::/48</text>
      <text x="174" y="334" font-size="12.5" class="t-mono" text-anchor="middle">rtr-1a [<tspan font-weight="700">FRR</tspan>] &#8644; <tspan font-weight="700">iBGP</tspan> &#8644; rtr-1b [<tspan font-weight="700">FRR</tspan>]</text>
      <text x="174" y="353" font-size="11.5" class="t-mono" text-anchor="middle">(next-hop-self | GW: .1 / ::1)</text>
    </g>
    <g class="entity" id="ent0005">
      <rect x="468" y="186" width="204" height="94" class="box-transit" rx="6" ry="6"/>
      <text x="570" y="208" font-size="15.5" class="t-heading" text-anchor="middle">AS 3 (65003)</text>
      <text x="570" y="227" font-size="12.5" class="t-mono" text-anchor="middle">198.18.3.0/24</text>
      <text x="570" y="244" font-size="12.5" class="t-mono" text-anchor="middle">2001:db8:3::/48</text>
      <text x="570" y="263" font-size="12.5" class="t-mono" text-anchor="middle">rtr-3 [<tspan font-weight="700">BIRD</tspan>]</text>
    </g>
    <g class="entity" id="ent0004">
      <rect x="468" y="366" width="204" height="94" class="box-transit" rx="6" ry="6"/>
      <text x="570" y="388" font-size="15.5" class="t-heading" text-anchor="middle">AS 4 (65004)</text>
      <text x="570" y="407" font-size="12.5" class="t-mono" text-anchor="middle">198.18.4.0/24</text>
      <text x="570" y="424" font-size="12.5" class="t-mono" text-anchor="middle">2001:db8:4::/48</text>
      <text x="570" y="443" font-size="12.5" class="t-mono" text-anchor="middle">rtr-4 [<tspan font-weight="700">FRR</tspan>]</text>
    </g>
    <g class="entity" id="ent0006">
      <rect x="814" y="274" width="304" height="98" class="box-as2" rx="6" ry="6"/>
      <text x="966" y="296" font-size="15.5" class="t-heading" text-anchor="middle">AS 2 (65002)</text>
      <text x="966" y="315" font-size="12" class="t-mono" text-anchor="middle">198.18.2.0/24 | 2001:db8:2::/48</text>
      <text x="966" y="334" font-size="12.5" class="t-mono" text-anchor="middle">rtr-2a [<tspan font-weight="700">BIRD</tspan>] &#8644; <tspan font-weight="700">iBGP</tspan> &#8644; rtr-2b [<tspan font-weight="700">BIRD</tspan>]</text>
      <text x="966" y="353" font-size="11.5" class="t-mono" text-anchor="middle">(next-hop-self | GW: .1 / ::1)</text>
    </g>
    <g class="entity" id="ent0001">
      <rect x="400" y="506" width="340" height="86" class="box-ix" rx="6" ry="6"/>
      <text x="570" y="529" font-size="15.5" class="t-heading" text-anchor="middle">IXP Route Server (AS 65099)</text>
      <text x="570" y="548" font-size="12.5" class="t-mono" text-anchor="middle">rs-ix [<tspan font-weight="700">BIRD</tspan>] | br-ix (QoS: 1 Mbps)</text>
      <text x="570" y="566" font-size="12" class="t-mono" text-anchor="middle">192.0.2.0/24 | 2001:db8:99::/64</text>
      <text x="570" y="582" font-size="11" class="t-mono" text-anchor="middle">(Sem prepending de ASN)</text>
    </g>
    <g class="entity" id="ent0007">
      <rect x="32" y="506" width="284" height="96" class="box-lan-a" rx="6" ry="6"/>
      <text x="174" y="528" font-size="15.5" class="t-heading" text-anchor="middle">Rede A (LAN 1)</text>
      <text x="174" y="547" font-size="12" class="t-mono" text-anchor="middle">198.18.1.0/24 | 2001:db8:1::/64</text>
      <text x="174" y="565" font-size="12.5" class="t-mono" text-anchor="middle">OVS: br-lan-a</text>
      <text x="174" y="583" font-size="12" class="t-mono" text-anchor="middle">pc-a1 (.11/::11) | pc-a2 (.12/::12)</text>
    </g>
    <g class="entity" id="ent0008">
      <rect x="854" y="4" width="256" height="98" class="box-atk" rx="6" ry="6"/>
      <text x="982" y="27" font-size="15.5" class="t-heading" text-anchor="middle">AS 5 - Atacante (65432)</text>
      <text x="982" y="46" font-size="12.5" class="t-mono" text-anchor="middle">ExaBGP / BIRD</text>
      <text x="982" y="65" font-size="11.5" class="t-mono" text-anchor="middle">Hijack: .1.0/25 &amp; :1::/49</text>
      <text x="982" y="83" font-size="11.5" class="t-mono" text-anchor="middle">Bogon: 192.168/16 &amp; fc00::/7</text>
    </g>
    <g class="entity" id="ent0009">
      <rect x="824" y="506" width="284" height="96" class="box-lan-b" rx="6" ry="6"/>
      <text x="966" y="528" font-size="15.5" class="t-heading" text-anchor="middle">Rede B (LAN 2)</text>
      <text x="966" y="547" font-size="12" class="t-mono" text-anchor="middle">198.18.2.0/24 | 2001:db8:2::/64</text>
      <text x="966" y="565" font-size="12.5" class="t-mono" text-anchor="middle">OVS: br-lan-b</text>
      <text x="966" y="583" font-size="12" class="t-mono" text-anchor="middle">pc-b1 (.11/::11) | pc-b2 (.12/::12)</text>
    </g>
    <g class="link" id="lnk10">
      <path d="M326,346 L468,412" class="edge" id="AS1-AS4"/>
      <g transform="translate(397, 379) rotate(24.9)" text-anchor="middle">
        <text x="0" y="-20" font-size="12" class="t-edge">VLAN 14 (rtr-1a)</text>
        <text x="0" y="-6" font-size="12" class="t-edge">198.19.0.2/31</text>
        <text x="0" y="14" font-size="11.5" class="t-edge">2001:db8:14::/127</text>
      </g>
    </g>
    <g class="link" id="lnk11">
      <path d="M326,300 L468,234" class="edge" id="AS1-AS3"/>
      <g transform="translate(397, 267) rotate(-24.9)" text-anchor="middle">
        <text x="0" y="-20" font-size="12" class="t-edge">VLAN 13 (rtr-1b)</text>
        <text x="0" y="-6" font-size="12" class="t-edge">198.19.0.0/31</text>
        <text x="0" y="14" font-size="11.5" class="t-edge">2001:db8:13::/127</text>
      </g>
    </g>
    <g class="link" id="lnk12">
      <path d="M570,366 L570,280" class="edge" id="AS4-AS3"/>
      <text x="580" y="309" font-size="12" class="t-edge" text-anchor="start">VLAN 34</text>
      <text x="580" y="325" font-size="12" class="t-edge" text-anchor="start">198.19.0.4/31</text>
      <text x="580" y="341" font-size="11.5" class="t-edge" text-anchor="start">2001:db8:34::/127</text>
    </g>
    <g class="link" id="lnk13">
      <path d="M672,412 L814,346" class="edge" id="AS4-AS2"/>
      <g transform="translate(743, 379) rotate(-24.9)" text-anchor="middle">
        <text x="0" y="-20" font-size="12" class="t-edge">VLAN 24 (rtr-2a)</text>
        <text x="0" y="-6" font-size="12" class="t-edge">198.19.0.8/31</text>
        <text x="0" y="14" font-size="11.5" class="t-edge">2001:db8:24::/127</text>
      </g>
    </g>
    <g class="link" id="lnk14">
      <path d="M672,234 L814,300" class="edge" id="AS3-AS2"/>
      <g transform="translate(743, 267) rotate(24.9)" text-anchor="middle">
        <text x="0" y="-20" font-size="12" class="t-edge">VLAN 23 (rtr-2b)</text>
        <text x="0" y="-6" font-size="12" class="t-edge">198.19.0.6/31</text>
        <text x="0" y="14" font-size="11.5" class="t-edge">2001:db8:23::/127</text>
      </g>
    </g>
    <g class="link" id="lnk15">
      <path d="M250,372 L450,506" class="edge-dashed" id="AS1-IX"/>
      <g transform="translate(345, 435.5) rotate(33.8)" text-anchor="middle">
        <text x="0" y="-20" font-size="11.5" class="t-edge">Backup (rtr-1a)</text>
        <text x="0" y="-6" font-size="11.5" class="t-edge">192.0.2.1/24</text>
        <text x="0" y="14" font-size="11" class="t-edge">2001:db8:99::1/64</text>
      </g>
    </g>
    <g class="link" id="lnk16">
      <path d="M690,506 L890,372" class="edge-dashed" id="IX-AS2"/>
      <g transform="translate(795, 435.5) rotate(-33.8)" text-anchor="middle">
        <text x="0" y="-20" font-size="11.5" class="t-edge">Backup (rtr-2a)</text>
        <text x="0" y="-6" font-size="11.5" class="t-edge">192.0.2.2/24</text>
        <text x="0" y="14" font-size="11" class="t-edge">2001:db8:99::2/64</text>
      </g>
    </g>
    <g class="link" id="lnk18">
      <path d="M174,506 L174,372" class="edge" id="RedeA-AS1"/>
    </g>
    <g class="link" id="lnk19">
      <path d="M672,204 L854,78" class="edge" id="AS3-AS5"/>
      <g transform="translate(796, 118.2) rotate(-34.7)" text-anchor="middle">
        <text x="0" y="-20" font-size="12" class="t-edge">VLAN 35</text>
        <text x="0" y="-6" font-size="12" class="t-edge">198.19.0.10/31</text>
        <text x="0" y="14" font-size="11.5" class="t-edge">2001:db8:35::/127</text>
      </g>
    </g>
    <g class="link" id="lnk21">
      <path d="M966,506 L966,372" class="edge" id="RedeB-AS2"/>
    </g>
  </g>
</svg>

*BGP-in-a-Box: topologia Dual-Stack completa com eBGP, iBGP simétrico, IXP com Route Server e nó atacante de testes.*

### Plano de endereçamento e inventário de VMs

| VM | Papel / AS | Daemon | IPv4 / IPv6 Principal | Enlaces / VLANs (IPv4 & IPv6) |
| :--- | :--- | :--- | :--- | :--- |
| `rtr-1a` | AS 1 (65001) | FRR | `198.18.1.1/24` / `2001:db8:1::1/64` | `br-lan-a`, VLAN 14 (`198.19.0.2/31`, `2001:db8:14::/127`), `br-ix` (`192.0.2.1/24`, `2001:db8:99::1/64`) |
| `rtr-1b` | AS 1 (65001) | FRR | `198.18.1.2/24` / `2001:db8:1::2/64` | `br-lan-a`, VLAN 13 (`198.19.0.0/31`, `2001:db8:13::/127`) |
| `rtr-2a` | AS 2 (65002) | BIRD | `198.18.2.1/24` / `2001:db8:2::1/64` | `br-lan-b`, VLAN 24 (`198.19.0.8/31`, `2001:db8:24::/127`), `br-ix` (`192.0.2.2/24`, `2001:db8:99::2/64`) |
| `rtr-2b` | AS 2 (65002) | BIRD | `198.18.2.2/24` / `2001:db8:2::2/64` | `br-lan-b`, VLAN 23 (`198.19.0.6/31`, `2001:db8:23::/127`) |
| `rtr-3` | AS 3 (65003) | BIRD | `198.18.3.1/32` / `2001:db8:3::1/128` | VLAN 13 (`.1`/`::1`), VLAN 34 (`.4`/`::0`), VLAN 23 (`.6`/`::0`), VLAN 35 (`.10`/`::0`) |
| `rtr-4` | AS 4 (65004) | FRR | `198.18.4.1/32` / `2001:db8:4::1/128` | VLAN 14 (`.3`/`::1`), VLAN 34 (`.5`/`::1`), VLAN 24 (`.9`/`::1`) |
| `rs-ix` | IXP (65099) | BIRD | `192.0.2.254/24` / `2001:db8:99::fe/64` | `br-ix` (Route Server Dual-Stack sem prepending de ASN) |
| `as5-atk` | AS 5 (65432) | ExaBGP | `198.19.0.11/31` / `2001:db8:35::1/127` | VLAN 35 (injeção de hijack `/25` & `/49` e bogons) |
| `pc-a1`, `pc-a2` | Rede A | Cliente | `.11`/`.12` e `::11`/`::12` | `br-lan-a` (GW `198.18.1.1` / `2001:db8:1::1`) |
| `pc-b1`, `pc-b2` | Rede B | Cliente | `.11`/`.12` e `::11`/`::12` | `br-lan-b` (GW `198.18.2.1` / `2001:db8:2::1`) |

## Próximos passos

<!-- Link para a Parte 2 via post-ref.html:
     Na Parte 2 (Virtualizando o laboratório), vamos descer para o host KVM, subir as bridges Open vSwitch, provisionar as 11 VMs Debian Trixie, configurar FRR, BIRD e ExaBGP e validar o BGP Dual-Stack funcionando. -->

## Referências

<!-- TODO: Converter para footnotes quando o texto for redigido:
- RFC 1105 - A Border Gateway Protocol (BGP) (https://datatracker.ietf.org/doc/html/rfc1105)
- RFC 4271 - A Border Gateway Protocol 4 (BGP-4) (https://datatracker.ietf.org/doc/html/rfc4271)
- RFC 4760 - Multiprotocol Extensions for BGP-4 (https://datatracker.ietf.org/doc/html/rfc4760)
- RFC 3021 - Using 31-Bit Prefixes on IPv4 Point-to-Point Links (https://datatracker.ietf.org/doc/html/rfc3021)
- RFC 6164 - Using 127-Bit IPv6 Prefixes on Inter-Router Links (https://datatracker.ietf.org/doc/html/rfc6164)
- RFC 2544 / RFC 3849 / RFC 5737 / RFC 7947
-->
