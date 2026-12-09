---
layout: post
title: "BGP in a Box, Parte 3 - Falhas, engenharia de caos e incidentes reais"
subtitle: "Quebrando links com OpenFlow e netem, lendo pacotes BGP no fio e reproduzindo Facebook 2021, Japão 2017 e YouTube 2008"
author:
  - "Eduardo N. S. R."
date: 2026-11-27 12:00:00 GMT-3
ref_id: bgp-in-a-box-incidentes
permalink: /posts/bgp-in-a-box-incidentes/
category: Tutoriais
tags: [Redes, BGP, Segurança, OpenFlow, Linux, draft]
published: false
---

<!-- WIREFRAME (Parte 3 de 3): Introdução curta referenciando as Partes 1 e 2 via post-ref.html (bgp-in-a-box-fundamentos e bgp-in-a-box-laboratorio), sem footnotes no 1º parágrafo.
     Objetivo desta Parte 3: colocar o laboratório sob estresse real com OpenFlow, tc netem, tcpdump e ExaBGP, reproduzindo tanto falhas de infraestrutura quanto incidentes históricos do BGP. -->

> [!NOTE] Escopo do rascunho e repositório parceiro
> Este arquivo é o wireframe da **Parte 3** da série **BGP in a Box**. Todos os scripts de injeção de falha (`fail-*.sh`, `netem-*.sh`, `attack-*.sh`) e arquivos de suporte ficam no repositório parceiro [vndmtrx/bgp-in-a-box](https://github.com/vndmtrx/bgp-in-a-box).

{% include toc.html %}

## Topologia de referência para os testes de caos

<!-- Referência rápida dos ASNs, VLANs, enlaces /31 e /127 e do nó atacante AS 5 (65432) para acompanhar os experimentos abaixo. -->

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

*Topologia Dual-Stack de referência para os experimentos de falha, captura e segurança.*

## Simulando falhas de infraestrutura com OpenFlow e netem

<!-- Desenvolver os testes de resiliência, convergência, degradação e inspeção de pacotes usando ovs-ofctl e tc netem no host KVM: -->

### Experimento 4: queda parcial e o papel do iBGP

<!-- TODO:
     - Comando: ovs-ofctl add-flow br-transit "dl_vlan=14,actions=drop" (derruba rtr-1a <-> AS 4).
     - Mostrar no rtr-1a a rota mudando o next-hop para rtr-1b (via iBGP) -> AS 3 -> AS 2 (em IPv4 e IPv6).
     - Mostrar o mtr mudando de caminho sem perder conectividade. -->

### Experimento 5: queda total do trânsito e failover para o IXP de 1 Mbps

<!-- TODO:
     - Derrubar VLAN 13 e VLAN 14 via ovs-ofctl com iperf3 rodando continuamente.
     - Mostrar a queda imediata do throughput para ~1 Mbps (provando o QoS do OVS na br-ix).
     - Remover as regras OpenFlow e mostrar o failback automático para a banda alta. -->

### Experimento 6: degradando enlaces com latência, jitter e perda de pacotes

<!-- TODO:
     - Aplicar tc qdisc add dev vnetX root netem delay 80ms 20ms distribution normal loss 5% no enlace principal.
     - Mostrar o comportamento clássico do BGP: por não medir latência nem perda (apenas política/AS_PATH), o BGP NÃO troca de rota automaticamente enquanto os keepalives continuam passando.
     - Aumentar a perda até derrubar keepalives/BFD e observar o momento exato em que o failover dispara. -->

### Experimento 7: anatomia dos pacotes BGP no fio com tcpdump

<!-- TODO:
     - Captura via tcpdump -ni any port 179 -vv (ou direto na porta vnet* do host) durante uma reconexão/failover.
     - Mostrar na prática as mensagens OPEN, KEEPALIVE, UPDATE (Path Attributes: AS_PATH, NEXT_HOP, LOCAL_PREF) e WITHDRAW (Withdrawn Routes). -->

## Reproduzindo incidentes reais da história da internet

<!-- Seção de encerramento prático: usar o lab para recriar apagões e falhas famosas do BGP. -->

### Experimento 8: o apagão do Facebook de 2021

<!-- TODO:
     - Serviço DNS/HTTP de teste rodando em pc-a1 (198.18.1.11 / 2001:db8:1::11).
     - Simular manutenção errada no AS 1 retirando o anúncio de 198.18.1.0/24 e 2001:db8:1::/48 (BGP WITHDRAW total).
     - Mostrar na captura de pacotes o WITHDRAW propagando e pc-b1 perdendo resolução e acesso, mesmo com todas as VMs ligadas. -->

### Experimento 9: Route Leak ao estilo Japão 2017

<!-- TODO:
     - Remover temporariamente o filtro de saída de um AS de borda, fazendo-o re-anunciar rotas de trânsito aprendidas de um vizinho para outro (violando a regra valley-free).
     - Mostrar a tabela BGP contaminada (AS_PATH inesperado) e como uma prefix-list estrita de saída impede o vazamento. -->

### Experimento 10: Prefix Hijack estilo YouTube 2008 e filtros de bogons

<!-- TODO:
     - Desligar temporariamente o filtro no rtr-3 e injetar via ExaBGP (AS 5 / 65432):
       1) 198.18.1.0/25 e 2001:db8:1::/49 (Longest Prefix Match roubando tráfego do AS 1 -> buraco negro).
       2) 192.168.0.0/16 e fc00::/7 (bogons IPv4 e IPv6).
       3) Rajada de prefixos para acionar maximum-prefix.
     - Reativar os filtros no BIRD (rtr-3) e mostrar os anúncios maliciosos sendo rejeitados antes de chegar ao AS 2. -->

## Conclusão

<!-- Fechamento direto da trilogia:
     - O que o laboratório prova sobre como a internet realmente funciona (confiança explícita, filtros e políticas).
     - Próximos passos possíveis para quem quiser ir além (RPKI/RTR com Routinator, EVPN/VXLAN, FlowSpec). -->

## Referências

<!-- TODO: Converter para footnotes quando o texto for redigido:
- Post-mortem Facebook Outage (Outubro 2021) - Cloudflare Blog / Meta Engineering
- Relatório Google/Japan BGP Route Leak (Agosto 2017) - BGPmon / ThousandEyes
- Relatório Pakistan Telecom / YouTube Hijack (Fevereiro 2008) - RIPE NCC
- RFC 7454 - BGP Operations and Security (https://datatracker.ietf.org/doc/html/rfc7454)
- Documentação tc-netem (https://man7.org/linux/man-pages/man8/tc-netem.8.html)
-->
