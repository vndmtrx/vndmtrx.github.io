---
layout: post
title: "Changelog & Notas de Lançamento"
subtitle: "Registro cronológico das melhorias de layout, design system e qualidade de vida do blog"
date: 2024-03-23 08:00:00 -0300
modified_date: 2026-12-10 21:05:00 -0300
author:
  - "Eduardo N. S. R."
ref_id: changelog
permalink: /changelog/
tags: [Changelog, Design System, Jekyll]
category: Artigos
---

Este documento registra, em ordem cronológica reversa, a evolução estrutural e visual do **Vndmtrx**, desde a adoção do design system próprio até os ajustes mais recentes de usabilidade. Para testar os componentes ao vivo, acesse o {% include post-ref.html ref_id="showcase" text="Showcase de Elementos & Design System" %}; para a história por trás da reforma, leia {% include post-ref.html ref_id="lanternagem-blog" text="A Odisséia da Lanternagem Estética do Blog" %}.

### v2.5: Qualidade de Vida, Busca e Botões Unificados

- **Busca client-side (`Ctrl+K` / `Cmd+K`):** índice `search.json` minificado em uma linha, contagem de resultados em tempo real, navegação por teclado (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`) e limpeza automática ao fechar o modal.
- **Botões flutuantes unificados (`_floating-btn.scss`):** `#theme-toggle` (agora também com atalho `Alt+T`) e `#back-to-top` compartilham o mesmo mixin SCSS, com alinhamento, sombras, elevação no `:hover` e anel de foco restrito a `:focus-visible`.
- **Âncoras nos títulos (`#`):** cabeçalhos `h2` e `h3` dentro dos posts exibem `#` no hover e copiam o link direto da seção para a área de transferência ao clicar.
- **Download em blocos de código:** botão **Baixar** exibido apenas em blocos marcados explicitamente com `data-filename`.
- **QR Code Pix em SVG:** modal **Apoie** atualizado para carregar `assets/images/pix-qrcode.svg` vetorial com `loading="lazy"`.
- **Tipografia e blocos expansíveis:** justificação com hifenização (`hyphens: auto`) em `article details` e quebra de linha aprimorada para código inline em texto justificado.
- **SEO e Microformats2:** remoção do Microdata inline (`itemscope`/`itemprop`) redundante com o JSON-LD do `jekyll-seo-tag` em `_layouts/post.html`, mantendo e atualizando os Microformats2 (`dt-updated`, `p-summary` e `p-category`).
- **Dependências:** atualização das gems do Jekyll e plugins via `bundle update`.

### v2.4: Citações Acadêmicas, BibTeX e Open Graph

- **Bloco de citação ABNT/BibTeX:** inclusão automática de citação formatada ao final dos posts e geração de `referencias.bib` na raiz do site.
- **Metadados acadêmicos:** adição de `citation_author_orcid` no `<head>` e suporte a `modified_date` tanto na citação ABNT quanto no campo `note` do BibTeX.
- **Open Graph otimizado:** geração de banner `og-image.jpg` (`1200×627` e Retina `2400×1260`) com as fontes do blog e uso de `subtitle` como `description`.
- **Botão de copiar compacto:** transição para ícone discreto que expande no hover, removendo o tooltip redundante.
- **CI e cache:** remoção do cache incremental de `_site` no workflow de deploy e adição de cache-busting no `style.css`.

### v2.3: Trilhas, ref_id e Analytics Privado

- **Sistema de Trilhas e `ref_id`:** introdução de referências cruzadas resilientes (`post-ref.html`), URLs estruturadas em `/tutoriais/<trilha>/<slug>/` e redirects automáticos.
- **Unificação de séries:** capítulos consolidados em `parts` com `ref_id` e reordenação da prioridade das séries.
- **Copiar código e gráficos:** botão de copiar em blocos `<pre>` e classe `.plot-invert` para inversão automática de gráficos no tema escuro.
- **GoatCounter em produção:** métrica leve e sem cookies restrita ao ambiente de produção.

### v2.2: Tema Escuro Monokai e Barra de Leitura

- **Paleta Monokai no tema escuro:** contraste calibrado para leitura noturna, com logo dedicada no rodapé.
- **Barra de progresso de leitura:** indicador visual contínuo no topo da página acompanhando o avanço do artigo.
- **Diagramas Mermaid:** suporte às classes `info` e `warning` além de estilização de clusters.
- **Botão de tema:** correção do artefato visual de clipping no `:hover`.

### v2.1: KaTeX Local, TOC Reutilizável e Tabelas Responsivas

- **KaTeX 100% offline:** CSS, JS e fontes `.woff2` servidos localmente, eliminando CDNs externas.
- **Sumário (TOC):** include reutilizável para índice de seções nos posts e páginas.
- **Tabelas e código:** wrapper com scroll horizontal responsivo em tabelas largas e melhor quebra de linha para código inline.
- **CI e auditoria:** adição do `html-proofer` para validação automática de links e HTML, atualização das GitHub Actions (`actions/cache` v6) e cache de build.

### v2.0: Fundação do Design System

- **Pico CSS v2:** adoção do framework semântico minificado como base visual.
- **SCSS modular:** migração do `style.scss` para entrypoint `@use "main"`, com tokens em `_variables.scss` e escala tipográfica fluida em `_typography.scss`.
- **Layouts refatorados:** reestruturação semântica de `base`, `home`, `post`, `page`, `category`, `tag` e `serie`, com sticky footer, hero cards e timeline de capítulos.
- **Componentes DRY:** criação de `post-list` e cards reutilizáveis para categorias e trilhas.
- **Callouts e código:** estilização de callouts GFM harmonizados com a paleta e realce de sintaxe Rouge para os temas claro e escuro.
- **Tags, paginação e Pix:** nuvem de tags em flexbox, controles de paginação e modal Pix com trava de scroll nativa.

### v1.4: Open Props e Modularização do Monolito

- **Design tokens intermediários:** adoção temporária de variáveis com **Open Props** para padronizar cores, espaçamentos e tipografia.
- **Modularização do CSS:** quebra do arquivo monolítico em módulos granulares (`_sass/`) para facilitar a manutenção.
- **Consolidação de tokens:** limpeza de skins alternativos, remoção de includes mortos e preparação do terreno para o Pico CSS v2.

### v1.3: Mermaid v12, Trilhas e Stack Jekyll 4.4

- **Diagramas Mermaid v12:** carregamento condicional apenas em posts com `mermaid: true` e alternância dinâmica entre tema claro e escuro.
- **Hubs de navegação:** criação das páginas e layouts de **Categorias** e **Trilhas de Estudo** (arquitetura hub e spoke).
- **Stack Jekyll 4.4:** atualização para Jekyll 4.4 e Dart Sass moderno.
- **Paginação e limpeza:** migração da paginação para `jekyll-paginate-v2` (autopages) e remoção de workflows legados e `jekyll-archives`.
- **SEO e infraestrutura:** configuração de domínio, `sitemap.xml`, `robots.txt` e abertura de links externos com `target="_blank"`.

### v1.2: Modal Pix, Callouts GFM e Módulo de Tags

- **Modal de apoio via Pix:** botão no cabeçalho e janela modal para doações com cópia rápida da chave aleatória.
- **Callouts GFM:** integração do plugin `jekyll-gfm-admonitions` para caixas de aviso nativas em Markdown.
- **Módulo de tags:** página e template dedicados para navegação e filtragem por tags.
- **Ajustes de layout:** refinamentos na exibição de taxonomias e alinhamento de blocos no tema Minima.

### v1.1: Alternador de Temas e Remoção de FOUC

- **Alternador claro/escuro:** botão flutuante para troca de tema persistida via `localStorage`.
- **Remoção de FOUC:** script inline no `custom-head.html` aplicando o tema salvo antes da renderização da página.
- **Temas CSS de teste:** inclusão e calibração de folhas de estilo dedicadas para os modos claro e escuro.

### v1.0: Era Minima e Primeiras Customizações

- **Base Minima:** adoção inicial do tema padrão do Jekyll/GitHub Pages como ponto de partida do blog.
- **Head customizado e prefetch:** criação do `custom-head.html` e inserção de `prefetch` para as folhas de estilo do site.
- **Tipografia e leitura:** troca de fontes, ajustes de ritmo tipográfico e adoção de texto justificado nos artigos.
- **Padronização de posts:** uniformização dos títulos, cabeçalhos, metadados e geração de thumb do blog.
- **Página Sobre e RSS:** reformulação da página *About* com destaque editorial e ajustes no feed RSS.
