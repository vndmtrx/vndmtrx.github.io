---
layout: post
title: "Ressuscitando um Redmi Note 9S de 2020"
subtitle: "Porque hardware antigo não precisa virar lixo eletrônico só porque a fabricante decidiu pela obsolescência programada"
author:
  - "Eduardo N. S. R."
date: 2026-12-02 19:14:00 GMT-3
ref_id: ressuscitando-redmi-note-9s
permalink: /posts/ressuscitando-redmi-note-9s/
tags: [Android, LineageOS, Hardware, Redes, Performance]
category: Artigos
---

Existe um tipo muito específico de desperdício na indústria de tecnologia que me tira do sério: pegar um celular perfeitamente funcional, com tela inteira, 6 GB de RAM e bateria quase nova, e vê-lo se arrastar como uma carroça só porque o fabricante resolveu parar de atualizar o sistema. No meu caso, o condenado da gaveta era um Xiaomi Redmi Note 9S de 2020, rodando a MIUI 14 em cima do Android 12, com patch de segurança congelado em fevereiro de 2023.

Dois segundos inteiros só para abrir a tela de Configurações.

A conversa mole padrão de quem se conformou com a obsolescência programada é sempre a mesma: "Ah, mas celular com seis anos de idade já deu o que tinha que dar, o processador não aguenta mais os apps modernos". Aham, senta lá. O Snapdragon 720G não ficou magicamente mais lento com o tempo. Quem engordou até sufocar o hardware foi a pilha de serviços de propaganda, telemetria e bloatware que a MIUI arrasta em segundo plano.

Em vez de deixar o bichinho morrer na gaveta, resolvi abrir o capô via ADB, medir o desempenho real antes e depois sem achismo, e dar duas vidas novas para o aparelho: painel dedicado de Android Auto no guidão da minha moto (uma Twister) e laboratório de redes portátil com Android 15, root e terminal Linux no bolso. No caminho, claro, teve atualização recusada pela própria Xiaomi, bug velho no Mi Unlock, pegadinha de cache no AdAway e uma novela inteira tentando controlar meu climatizador por infravermelho.

{% include toc.html %}

## O diagnóstico inicial: hardware inteiro, software sufocado

Antes de sair formatando tudo no impulso, pluguei o Redmi Note 9S no cabo USB e puxei um raio-X completo via ADB. O resultado deixou claro que o problema não era desgaste físico:

```text
=== SYSTEM ===
Xiaomi / Redmi Note 9S (curtana_global)
Android 12 | MIUI V14.0.3.0.SJWMIXM | Security Patch: 2023-02-01
Bootloader locked: 1 | Verified Boot: green | SELinux: Enforcing
=== BATTERY ===
health: GOOD | temperature: 31.5 C | Estimated battery capacity: 4922 mAh
=== STORAGE & MEMORY ===
/data: 13G used / 105G total (92G free) | RAM: 5.58 GB usable
```
*Raio-X inicial do Redmi Note 9S ainda na MIUI 14: bateria com ~98% da capacidade original de 5.020 mAh.*

Quase cinco mil miliampères-hora de saúde de bateria num aparelho de 2020. Jogar isso fora seria crime.

O gargalo saltou na tela logo no comando seguinte. O `pm list packages` devolveu 321 pacotes de sistema e 23 apps de terceiros, recheados de quinquilharia promocional (Candy Crush, Kwai, Kwai Lite, TikTok, Amazon AppManager, WPS Lite e jogos casuais pré-instalados). No `top`, o `com.miui.msa.global` (MIUI System Ads, o servidor oficial de propaganda da Xiaomi) mastigava 212 MB de RAM em segundo plano com o celular parado em cima da mesa.

Tentei primeiro uma faxina conservadora sem trocar de ROM: desabilitei 15 serviços de telemetria e anúncios da Xiaomi e da Meta (`msa`, `analytics`, `miui.daemon`, `miservice`, `bugreport`, `hybrid`, `facebook.services`, `facebook.appmanager`) com `pm disable-user --user 0` e desinstalei os 14 apps promocionais com `pm uninstall --user 0`. O espaço usado caiu de 13 GB para 10 GB na hora.

Só que quando fui ajustar as escalas de animação para `0.5x` e configurar DNS privado via `adb shell settings put`, a MIUI bateu a porta na minha cara:

```text
Exception occurred while executing 'put':
java.lang.SecurityException: Permission denial: writing to settings requires:android.permission.WRITE_SECURE_SETTINGS
```
*A MIUI travando um comando básico de `adb shell settings put` porque exige ativar "Depuração USB (Configurações de segurança)", que por sua vez exige Conta Mi e chip SIM.*

Burocracia demais para um Android 12 sem patch de segurança desde 2023. Limpar a MIUI dá um alívio temporário, mas não resolve a raiz do problema. Hora de partir pro LineageOS 22.2 (Android 15) [^1].

## A pegadinha do firmware e o desbloqueio sem espera

A família `miatoll` (que junta Redmi Note 9S `curtana`, Note 9 Pro, Note 9 Pro Max e POCO M2 Pro) tem uma exigência clara na Wiki oficial do LineageOS [^2]: o aparelho precisa estar com o firmware base `V14.0.4.0.SJWMIXM`. O meu estava um passo atrás, na `V14.0.3.0.SJWMIXM`.

Parecia serviço de cinco minutos: baixar o ZIP oficial da Xiaomi (`miui_CURTANAGlobal_V14.0.4.0.SJWMIXM_e2b5a2bc43_12.0.zip`, 2,68 GB), validar o hash MD5 (`E2B5A2BC430821AA61459AE8323EAB0B`, 100% íntegro), mandar pro celular via `adb push` e aplicar pelo Atualizador da MIUI.

Não funcionou. O Atualizador da MIUI recusou o pacote oficial da própria Xiaomi com o aviso genérico de que não era possível instalar uma ROM não oficial.

A explicação é clássica no ecossistema Xiaomi: a build `14.0.4.0` ficou marcada como *Mi Pilot* (beta estável) ou saiu da lista de validação OTA para contas comuns. Com o bootloader bloqueado, o atualizador consulta o servidor da fabricante e barra o ZIP na hora.

A saída foi inverter a ordem do jogo. O desbloqueio do bootloader não exige estar na `14.0.4.0`, e o que o LineageOS realmente precisa dessa versão são apenas algumas partições de firmware de baixo nível (`modem`, `abl`, `aop`, `tz`, `dsp`, `xbl`, `keymaster` e seus backups). O `system` e o `vendor` da MIUI vão ser pulverizados de qualquer jeito.

No caminho até o Mi Unlock, claro, a Xiaomi entregou duas rasteiras de brinde:

1. **Mi Unlock 6.5.224.28:** quebrou ao tentar instalar o driver USB procurando `MiUsbDriver.exe`, quando dentro da própria pasta o binário se chamava `driver_install_64.exe` (bug conhecido, resolvido atualizando para a versão `7.6`).
2. **Verificação por SMS:** a autenticação da Conta Mi exigiu código por SMS, sem oferecer e-mail. Como o aparelho já estava em modo Fastboot (sem rádio celular ativo), foi preciso reiniciar no Android para receber o SMS, autenticar no PC e voltar ao Fastboot em seguida.

Quando finalmente cliquei em *Unlock*, veio o alívio do dia: *Unlocked successfully* na hora, sem o castigo padrão de 168 horas (7 dias) de espera.

Com `fastboot getvar unlocked` respondendo `yes`, extraí a pasta `firmware-update` de dentro do ZIP da `14.0.4.0` e gravei as partições primárias e de backup via `fastboot`, exatamente como manda a Wiki do LineageOS [^2].

> [!NOTE]
> Versões recentes do `fastboot` oficial do Google imprimem `Fetching super ... FAILED (unknown command)` ao gravar partições em aparelhos mais antigos como o Redmi Note 9S. Não entre em pânico: o bootloader antigo apenas não implementa `fetch:super`, e a gravação segue normalmente com `Sending ... OKAY` e `Writing ... OKAY`.

## Medindo antes de formatar: o baseline da MIUI 14

Todo mundo que instala Custom ROM jura de pé junto que o celular "ficou voando". Eu não queria ficar no efeito placebo; queria números reproduzíveis no mesmo hardware.

Como o desbloqueio do bootloader já tinha feito *factory reset* completo na MIUI 14, eu tinha o cenário perfeito de comparação: MIUI 14 recém-formatada contra LineageOS 22.2 recém-instalado (já com MindTheGapps, Magisk, Droid-ify e Obtainium no aparelho).

Escrevi dois scripts simples de shell (`bench.sh` e `bench_cpu.sh`) para rodar exatamente a mesma bateria via ADB nos dois sistemas:

- **Sistema e memória:** contagem de pacotes ativos, processos em repouso (`ps -A`), `MemAvailable`, `SwapFree` e espaço ocupado em `/data`.
- **CPU Single-Core e Multi-Core (8 threads):** `sha256sum` em 256 MB (1 núcleo) e 1.024 MB em paralelo (8 núcleos), compressão `gzip -1` em 128 MB, e cálculo puro de ponto flutuante em `awk` rodando 2 milhões de iterações de `sqrt(i)*sin(i)` em 1 e 8 threads.
- **Armazenamento (I/O sequencial):** escrita de 512 MB em `/data/local/tmp` com `conv=fsync` e leitura sequencial de 512 MB.
- **Responsividade real:** média de 3 aberturas a frio (*cold start*) do app Configurações via `am force-stop` + `am start -W`, além do perfil de frames no `dumpsys gfxinfo`.

Na MIUI 14 recém-formatada, mesmo sem nenhum app meu instalado, o resultado já explicava por que o aparelho parecia cansado: 330 pacotes ativos, 873 processos, 9,3 GB ocupados em `/data` e uma média de 2.155 ms (3.150 / 1.333 / 1.981 ms) só para abrir a tela de Configurações, com pico de 200 ms no percentil 99 do `gfxinfo`.

## A troca de sistema: LineageOS 22.2, MindTheGapps e Magisk

Com o baseline salvo e o hardware conferido (baseband `MPSS.AT.4.4.c6-00071-RENNELL_GEN_PACK-3`, 36 sensores, GPS, biometria, IR Blaster e painel 1080x2400 a 60 Hz), mandei o Redmi de volta pro Fastboot e gravei o LineageOS Recovery:

```bash
fastboot flash recovery recovery.img
fastboot reboot recovery
```
*Gravação da partição de recovery (128 MB em 11,4 segundos) usando a imagem oficial da build 20261130.*

No Recovery, o fluxo foi o clássico da Wiki [^1]: *Factory reset* -> *Format data/factory reset* -> *Apply update* -> *Apply from ADB*.

1. **LineageOS 22.2 (`lineage-22.2-20261130-nightly-miatoll-signed.zip`):** 1,26 GB enviados por `adb sideload`, fechando no clássico `47%` / `Total xfer: 1.00x`.
2. **MindTheGapps 15 (`arm64`) [^3]:** após reiniciar para o Recovery, instalei o pacote mínimo da Google. Por quê? O Android Auto depende do Google Play Services para rodar, e o MindTheGapps entrega apenas o essencial (Play Services + Play Store), sem entupir o aparelho com YouTube, Chrome ou Gmail.
3. **Magisk v31.1 [^4]:** renomeei `Magisk-v31.1.apk` para `.zip` e mandei via sideload.

Aqui rolou o primeiro susto pós-instalação. O sideload do Magisk encerrou em `33%` (`Total xfer: 0.71x`) e, no primeiro boot do Android 15, `which su` não encontrou nada. Já estava separando o `boot.img` para fazer o patch manual quando instalei o APK do Magisk e abri o app: ele reconheceu o patch no kernel na hora, avisou que precisava da configuração adicional de ambiente (`/data/adb`), reiniciou sozinho e voltou entregando `/product/bin/su` (`31.1:MAGISKSU`).

### A pegadinha do AdAway e a bateria travada em 80 por cento

Com o root funcionando, ativei o *Systemless Hosts* nas configurações do Magisk para rodar o AdAway [^5] bloqueando anúncios no sistema inteiro sem gastar bateria com VPN local. Mesmo depois de ligar a chavinha do AdAway na aba SuperUsuário, o app insistia no erro: *"Não foi possível encontrar o binário su ou você não permitiu a permissão root do AdAway"*.

Armadilha clássica da biblioteca `libsu`.

Se você tenta abrir o modo root antes de liberar a permissão no Magisk, o processo guarda `root = false` em cache na memória até morrer de verdade. Um comando resolveu na hora:

```bash
adb shell am force-stop org.adaway
```
*Encerrando o processo em cache do AdAway; ao reabrir, o cartão de bloqueio por root ficou verde na mesma hora.*

Para proteger a bateria (já que o celular vai passar horas pendurado no cabo USB na moto), eu já tinha até baixado o módulo Magisk ACC (*Advanced Charging Controller*). Nem precisei instalar. O próprio LineageOS 22.2 trouxe o Controle de carregamento nativo em Configurações -> Bateria, permitindo travar a carga em 80% direto no kernel. Assim que ativei a chave, o ícone da bateria pausou o carregamento sozinho.

Antes de encerrar a limpeza, ainda dei uma última varrida depois de logar na Play Store. Mesmo no LineageOS, a loja tentou empurrar silenciosamente o `CapCut` (puxado pelo pacote stub `android.autoinstalls.config.Xiaomi.qssi`), além do `com.google.ar.core` e do `com.google.android.safetycore` (serviço recente da Google que roda modelos locais de classificação de mídia sensível). Arrancamos tudo com `pm uninstall --user 0`, e desabilitamos o navegador Jelly (já que coloquei o Firefox) e o player Twelve.

### A sensação de tela travadinha no 60 Hz

Nos primeiros minutos usando o LineageOS 22.2, senti a rolagem meio "frameando", mesmo com a CPU 98% ociosa e o `SurfaceFlinger` cravado em `60.00 Hz`. A causa era um combo simples: choque visual de sair do meu celular principal (um Galaxy S25+ de 120 Hz) para uma tela de 60 Hz, somado às animações padrão em `1.0x` e ao efeito de desfoque (*window blur*) do Android 15 pesando na Adreno 618.

Dessa vez, sem a MIUI no caminho, o ADB aceitou os ajustes sem reclamar:

```bash
adb shell settings put global window_animation_scale 0.5
adb shell settings put global transition_animation_scale 0.5
adb shell settings put global animator_duration_scale 0.5
adb shell settings put global disable_window_blurs 1
```
*Animações pela metade e desfoque de janela desligado: a interface ficou seca e ágil na hora.*

## O placar final: Antes e Depois

Rodei exatamente os mesmos scripts `bench.sh` e `bench_cpu.sh` no LineageOS 22.2 pós-reboot limpo (já com MindTheGapps, Magisk, Droid-ify e Obtainium instalados). Os números no mesmo hardware falam sozinhos:

| Métrica | MIUI 14 (Android 12) | LineageOS 22.2 (Android 15) | Ganho |
| :--- | :--- | :--- | :--- |
| **Patch de segurança** | `2023-02-01` | `2026-11-01` | +3 anos e 9 meses |
| **Kernel** | `4.14.190` | `4.14.336` | Mais atualizado |
| **Pacotes ativos** | 330 | 244 | -86 pacotes (-26%) |
| **Processos em repouso** | 873 | 787 | -86 processos |
| **RAM disponível** | 3,52 GB (64,6% livre) | 3,78 GB (69,1%; Swap 0 MB) | +260 MB livres |
| **Espaço ocupado em `/data`** | 9,3 GB (95 GB livres) | 2,3 GB (102 GB livres) | -7,0 GB (-75%) |
| **Cold start Configurações (média 3x)** | 2.155 ms | 295 ms | 7,3x mais rápido |
| **CPU Ponto Flutuante Single-Core** | 1.044 ms | 637 ms | +64% mais rápido |
| **CPU Ponto Flutuante Multi-Core (8T)** | 1.753 ms | 1.320 ms | +33% mais rápido |
| **CPU SHA-256 Single-Core (256 MB)** | 3.465 ms (74 MB/s) | 1.041 ms (246 MB/s) | 3,3x mais rápido |
| **CPU SHA-256 Multi-Core (1 GB, 8T)** | 5.251 ms (195 MB/s) | 964 ms (1.062 MB/s) | 5,4x mais rápido |
| **CPU GZIP Single-Core (128 MB)** | 2.106 ms (61 MB/s) | 632 ms (203 MB/s) | 3,3x mais rápido |
| **Disco Escrita Sequencial (512 MB)** | 3.188 ms (161 MB/s) | 2.771 ms (185 MB/s) | +15% mais rápido |
| **Disco Leitura Sequencial (512 MB)** | 498 ms (1.028 MB/s) | 285 ms (1.796 MB/s) | +75% mais rápido |
| **Temperatura (antes -> depois)** | 33,8 C -> 33,8 C | 34,7 C -> 34,7 C | Estável |

Mais ou menos 7 vezes mais rápido para abrir Configurações. Três a cinco vezes mais rápido em SHA-256 e GZIP. E 7 GB de disco devolvidos antes mesmo de começar a usar o aparelho.

No checklist de hardware, tudo bateu com o baseline: baseband idêntica (`MPSS.AT.4.4.c6-00071-RENNELL_GEN_PACK-3`), GPS, biometria, IR Blaster, USB OTG, Bluetooth LE e câmeras funcionando sem surpresas.

## Do painel da moto ao laboratório de redes

Com a máquina limpa e sobrando fôlego, o Redmi Note 9S assumiu dois papéis bem definidos.

### Painel de Android Auto na moto

Deixar o celular principal no guidão de uma moto tomando sol, chuva e vibração é pedir para quebrar o estabilizador óptico da câmera. Com o Headunit Revived instalado no Redmi, o meu S25+ fica protegido no bolso rodando o servidor de central multimídia do Android Auto (ativado nas configurações de desenvolvedor do Android Auto) e projeta tudo sem fio para a tela de 6,67 polegadas do Redmi via Hotspot.

Faltava um computador de bordo com hodômetro parcial no mapa.

Instalei o OsmAnd~ via Droid-ify [^6] no celular principal. Enquanto a versão gratuita da Play Store tranca o Android Auto atrás de assinatura paga, o OsmAnd~ do F-Droid entrega o app completo e mapas ilimitados de graça; só é preciso marcar *Fontes desconhecidas* nas opções de desenvolvedor do Android Auto.

Cheguei a considerar espetar um scanner Bluetooth ELM327 na Twister para jogar RPM e hodômetro da ECU na tela dividida. Ainda bem que chequei antes de gastar: esse modelo usa conector DLC vermelho de 4 pinos com protocolo K-Line proprietário da injeção Keihin, não OBD-II padrão de carro. Scanners ELM327 genéricos morrem em "No ECU Connection". Para a moto, o GPS do próprio celular resolve de graça e sem fio pendurado.

### Lab de redes, Wi-Fi e Linux no bolso

Para o lado de TI, instalei cinco apps open source direto das releases oficiais do GitHub: Termux (`arm64-v8a`, sempre a build do GitHub/F-Droid, nunca a da Play Store), PCAPdroid (captura `.pcap` por app em modo root, sem ocupar a interface VPN), WiFiAnalyzer, Material Files (navegação em `/` + SFTP/SMB) e Neo Backup. No Termux, basta um `pkg install root-repo && pkg install tsu nmap tcpdump dnsutils iproute2 mtr iperf3 openssh` para ter um terminal de diagnóstico acessível até por SSH do desktop.

O rádio Wi-Fi também surpreendeu.

Uma inspeção no subsistema de rede revelou o que o chipset Qualcomm (`qcacld-3.0`) entrega na prática: Wi-Fi 5 (`802.11ac` 2x2 MIMO até 866 Mbps), hotspot para até 32 clientes em 2,4 e 5 GHz, Wi-Fi Direct, Wi-Fi Aware, Wi-Fi RTT (`802.11mc`) e o arquivo `/sys/module/wlan/parameters/con_mode` exposto no kernel. Com root, dá para alternar para modo monitor passivo e capturar tráfego com `tcpdump` no Termux (para injeção ativa de pacotes, o caminho continua sendo um dongle USB via OTG).

Na parte de virtualização, apareceu o limite real de um processador de 2020: o Snapdragon 720G mantém o nível de exceção EL2 travado no firmware `hyp.mbn`, então não existe `/dev/kvm` para acelerar VMs QEMU. Para rodar Debian, Ubuntu ou Arch ali dentro, o caminho certo é `proot-distro` (ou `chroot` real usando o root, com desempenho quase nativo em ARM64).

### A novela do emissor infravermelho

O Redmi Note 9S tem um LED emissor IR no topo (somente TX; não existe receptor RX para clonar controles físicos apontando um pro outro). Tentei ser purista open source: baixei e extraí os arquivos `.ir` do repositório `Flipper-IRDB` [^7] na pasta Downloads do celular.

Fracasso em sequência.

O `IRemote` do F-Droid não enxergou nada porque só aceita formato `.json` próprio. O `IReDroid` (feito justamente para ler `.ir` do Flipper) também não respondeu bem nos testes, e o clássico `irplus` foi barrado pela própria Play Store no Android 15 por ter sido compilado para versão antiga do Android. No fim, o pragmatismo ganhou da teimosia: mandei um `rm -rf /sdcard/Download/*` nos arquivos baixados e fiquei com o próprio Mi Remote da Xiaomi, que rodou liso no LineageOS 22.2 e detectou meu climatizador de primeira (vale só testar também perfis de marcas irmãs do mesmo fabricante se alguma função secundária como *Swing* ou *LED* não responder no primeiro perfil).

## O que fica dessa história

Se tem uma coisa que separou esse processo de mais uma troca de ROM no chute foi medir antes de mexer e conferir a documentação antes de sair gastando ou reinstalando coisa à toa. Sem o baseline na MIUI recém-formatada, os 7,3x de ganho no cold start e os 7 GB devolvidos virariam só impressão subjetiva. Do mesmo jeito, entender que "firmware base" se resolve gravando só as partições de `firmware-update` via `fastboot` (e que o conector DLC de 4 pinos da Twister fala K-Line proprietário, não OBD-II) evitou tanto o bloqueio do atualizador da Xiaomi quanto a compra de um ELM327 inútil.

Com quase 98% de saúde de bateria, tela inteira e Android 15 recebendo patches mensais, um aparelho de 2020 que parecia condenado à gaveta ganhou mais dois a quatro anos de serviço real entre o guidão da moto e o laboratório de redes.

Custo total da brincadeira: zero reais.

## Referências

[^1]: **LineageOS Wiki - Xiaomi Redmi Note 9S (miatoll)** {*LineageOS*} ([Link](https://wiki.lineageos.org/devices/miatoll/))
[^2]: **LineageOS Wiki - Firmware Update for miatoll (curtana)** {*LineageOS*} ([Link](https://wiki.lineageos.org/devices/miatoll/fw_update/variant2/))
[^3]: **MindTheGapps 15.0.0 arm64 Releases** {*GitHub*} ([Link](https://github.com/MindTheGapps/15.0.0-arm64/releases))
[^4]: **Magisk Official Repository** {*GitHub / topjohnwu*} ([Link](https://github.com/topjohnwu/Magisk))
[^5]: **AdAway - Open Source Ad Blocker for Android** {*GitHub*} ([Link](https://github.com/AdAway/AdAway))
[^6]: **Droid-ify - F-Droid Client with Material UI** {*GitHub*} ([Link](https://github.com/Droid-ify/client))
[^7]: **Flipper-IRDB - Infrared Database for Flipper Zero** {*GitHub / Lucaslhm*} ([Link](https://github.com/Lucaslhm/Flipper-IRDB))
