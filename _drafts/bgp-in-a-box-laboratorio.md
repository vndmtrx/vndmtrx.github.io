---
layout: post
title: "BGP in a Box, Parte 2 - Virtualizando o laboratório"
subtitle: "Subindo 11 VMs Debian Trixie com KVM, Libvirt e Open vSwitch, configurando FRR, BIRD e ExaBGP e validando MP-BGP Dual-Stack"
author:
  - "Eduardo N. S. R."
date: 2026-11-27 11:00:00 GMT-3
ref_id: bgp-in-a-box-laboratorio
permalink: /posts/bgp-in-a-box-laboratorio/
category: Tutoriais
tags: [Redes, BGP, KVM, OpenVSwitch, Linux, draft]
published: false
---

<!-- WIREFRAME (Parte 2 de 3): Introdução curta referenciando a Parte 1 via post-ref.html (bgp-in-a-box-fundamentos), sem footnotes no 1º parágrafo.
     Objetivo desta Parte 2: explicar a camada de virtualização (KVM/Libvirt + OVS/OpenFlow + engenharia de caos), provisionar as 11 VMs Debian Trixie, configurar FRR, BIRD e ExaBGP e rodar os 3 primeiros experimentos de validação Dual-Stack. -->

> [!NOTE] Escopo do rascunho e repositório parceiro
> Este arquivo é o wireframe da **Parte 2** da série **BGP in a Box**. Scripts de provisionamento, definições XML do Libvirt, playbooks e configs completas estão no repositório parceiro [vndmtrx/bgp-in-a-box](https://github.com/vndmtrx/bgp-in-a-box).

{% include toc.html %}

## Relembrando a topologia do laboratório

<!-- Breve retomada visual para quem está acompanhando os comandos desta parte sem precisar voltar na Parte 1. -->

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

*Topologia de referência do BGP-in-a-Box (Dual-Stack IPv4 e IPv6).*

## A infraestrutura virtualizada com KVM, Libvirt e Open vSwitch

<!-- Desenvolver a base de virtualização e SDN antes de começar a subir as máquinas:
     - Por que KVM/Libvirt com VMs Debian Trixie completas em vez de contêineres/network namespaces: cada roteador tem seu próprio kernel Linux, pilha TCP/IP independente, sysctl isolado e comportamento real de boot/systemd.
     - Como o armazenamento com QCOW2 backing file + cloud-init permite clonar e recriar as 11 VMs em segundos usando pouco disco e ~4 GB de RAM.
     - Visão geral da arquitetura do host: VMs ligadas via interfaces virtio-net (vnet*) às bridges do Open vSwitch (br-lan-a, br-lan-b, br-transit e br-ix). -->

### KVM, Libvirt e a topologia física dentro do host

<!-- Desenvolver:
     - Papel do Libvirt na definição declarativa das VMs e das redes (<virtualport type='openvswitch'/> e portgroups por VLAN).
     - Separação limpa entre rede de gerência out-of-band (para SSH/Ansible sem rota padrão) e as interfaces de dados/BGP.
     - Como cada porta virtual vnet* no host corresponde a um "cabo de rede" real entrando no switch virtual. -->

### Open vSwitch e OpenFlow como malha programável

<!-- Desenvolver:
     - O que é o Open vSwitch (OVS) e por que ele substitui dezenas de Linux bridges comuns com uma única bridge br-transit segmentada por VLAN tags (13, 14, 23, 24, 34, 35).
     - Diferença clara de camadas: BGP decide rotas na Camada 3/7 dentro das VMs; OVS e OpenFlow operam no underlay L2/L4 no host.
     - Modo NORMAL (switch L2 tradicional) versus injeção pontual de regras OpenFlow via ovs-ofctl. -->

### Engenharia de caos na rede: quedas, gargalo, jitter e perda de pacotes

<!-- Desenvolver o "painel de controle" de falhas no host KVM (sem precisar entrar nas VMs):
     - Derrubar enlaces e simular rompimento de fibra: ovs-ofctl add-flow br-transit "dl_vlan=14,actions=drop" (ou bloqueio seletivo só da porta TCP 179 para testar hold-timers e BFD).
     - Simular gargalo de banda (link de backup de 1 Mbps): QoS linux-htb (max-rate) e ingress_policing_rate aplicados nos dois sentidos nas portas da bridge br-ix.
     - Injetar latência, jitter, ruído e perda de pacotes: tc qdisc netem (ex.: delay 80ms 20ms distribution normal loss 5% corrupt 1%) diretamente nas interfaces vnet* do host para degradar enlaces sem derrubar a sessão BGP imediatamente.
     - Observabilidade sem invadir as VMs: port mirroring (SPAN) no OVS e captura de pacotes (tcpdump) direto nas interfaces vnet* do host. -->

## Construindo a camada física virtual no host KVM

<!-- Desenvolver:
     - Comandos práticos para criar as bridges OVS, as redes Libvirt e a imagem base Debian Trixie (qcow2 com backing file).
     - Pacotes instalados nas VMs: frr, bird2, exabgp, mtr-tiny, traceroute, iperf3, tcpdump, dnsutils, curl.
     - Ajustes de sysctl nos roteadores: net.ipv4.ip_forward=1, net.ipv6.conf.all.forwarding=1 e net.ipv4.conf.all.rp_filter=2. -->

### Bridges Open vSwitch e limitação de banda no IXP

<!-- TODO: Inserir comandos ovs-vsctl para criar br-lan-a, br-lan-b, br-transit e br-ix + política linux-htb de 1 Mbps nas portas de rtr-1a e rtr-2a. -->

### Provisionamento das VMs Debian Trixie

<!-- TODO: Inserir script/template cloud-init e virt-install usando imagem base qcow2 com backing file. -->

## Configurando os daemons BGP na prática

<!-- Desenvolver:
     - Explicar timers curtos (5/15s ou BFD) para que os testes de convergência aconteçam em segundos, não em 3 minutos.
     - Mostrar lado a lado como a mesma política BGP (IPv4 + IPv6) é escrita no FRR e no BIRD. -->

### AS 1 e AS 4 com FRRouting

<!-- TODO: Inserir trechos comentados do frr.conf:
     - eBGP + iBGP (next-hop-self) entre rtr-1a e rtr-1b em IPv4 e IPv6 (address-family ipv6 unicast).
     - Route-maps: LOCAL_PREF alto no trânsito (200/150), baixo no IX (50) + AS_PATH prepend (3x) na saída do IX.
     - Prefix-list de saída (anunciar só 198.18.1.0/24 e 2001:db8:1::/48) e filtro de bogons. -->

### AS 2, AS 3 e Route Server com BIRD

<!-- TODO: Inserir trechos comentados do bird.conf:
     - Atenção ao protocol kernel (export all em ipv4 e ipv6) e protocol direct no BIRD.
     - iBGP simétrico entre rtr-2a e rtr-2b (next hop self).
     - Configuração de Route Server (rs client) no rs-ix para não inserir AS 65099 no AS_PATH.
     - Filtros de segurança no rtr-3 bloqueando bogons (RFC 1918 + fc00::/7) e prefixos não autorizados do AS 5 (65432). -->

### AS 5 com ExaBGP para injeção dinâmica

<!-- TODO: Explicar brevemente o papel do ExaBGP (não instala rotas no kernel; injeta anúncios via script/stdin) e mostrar o arquivo de configuração mínimo + comandos de anúncio dinâmico IPv4/IPv6. -->

## Validando o BGP funcionando em condições normais

<!-- Desenvolver os 3 primeiros experimentos com saídas reais de terminal: -->

### Experimento 1: inspeção das tabelas BGP em FRR e BIRD

<!-- TODO: Colar saídas de:
     - vtysh -c "show ip bgp summary" e "show ip bgp" no rtr-1a
     - birdc show protocols / birdc show route all no rtr-2a e rs-ix
     - Destacar: caminho principal escolhido via trânsito, backup pelo IX presente na RIB porém não selecionado. -->

### Experimento 2: caminho ponta a ponta e throughput no trânsito

<!-- TODO: Colar saídas de:
     - mtr -rn 198.18.2.11 e traceroute -n 198.18.2.11 a partir de pc-a1 (mostrando saltos /31 em 198.19.0.x)
     - iperf3 -c 198.18.2.11 mostrando banda cheia no trânsito. -->

### Experimento 3: validando MP-BGP Dual-Stack em IPv6

<!-- TODO: Colar saídas de:
     - vtysh -c "show bgp ipv6 unicast" no rtr-1a e birdc show route table master6 no rtr-2a
     - mtr -6 -rn 2001:db8:2::11 mostrando os saltos /127 em 2001:db8:XX::/127
     - iperf3 -6 -c 2001:db8:2::11 confirmando paridade de desempenho com IPv4. -->

## Próximos passos

<!-- Link para a Parte 3 via post-ref.html (bgp-in-a-box-incidentes):
     Com o laboratório Dual-Stack de pé e validado, na Parte 3 vamos quebrar tudo: injetar falhas com OpenFlow e tc netem, inspecionar pacotes BGP com tcpdump e reproduzir apagões famosos da história da internet. -->

## Referências

<!-- TODO: Converter para footnotes quando o texto for redigido:
- Documentação FRRouting (https://docs.frrouting.org/)
- Documentação BIRD 2 (https://bird.network.cz/?get_doc&v=20)
- Documentação Open vSwitch / ovs-ofctl (https://docs.openvswitch.org/)
- Documentação Libvirt Open vSwitch (https://libvirt.org/formatnetwork.html)
- Documentação ExaBGP (https://github.com/Exa-Networks/exabgp)
-->
