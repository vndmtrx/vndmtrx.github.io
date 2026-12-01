# frozen_string_literal: true

# Melhora a quebra de linha de <code> inline longo dentro de texto justificado,
# evitando "rios" de espaço em branco sem picotar tokens curtos:
# - Tokens com segmento contínuo < 16 caracteres permanecem intactos.
# - Tokens longos com delimitadores (_, ., /, -, :, =, ?, ,, &) recebem <wbr>
#   após cada delimitador para quebrar em pontos naturais (sem alterar o copy-paste).
# - Tokens longos que ainda mantenham bloco contínuo >= 18 caracteres sem
#   delimitadores (ex.: hashes MD5/SHA, base64) recebem a classe .code-break-all.
module InlineCodeWrap
  MIN_TOKEN_LEN = 16
  MIN_UNBROKEN_LEN = 18

  SKIP_OR_CODE_RE = /
    <(pre|script|style)\b[^>]*>[\s\S]*?<\/\1>
    |
    <code\b([^>]*)>([\s\S]*?)<\/code>
  /ix

  ENTITY_RE = /&(?:#\d+|#x[\da-fA-F]+|[a-zA-Z][\w-]*);/

  def self.plain_length(html_fragment)
    html_fragment.gsub(ENTITY_RE, "x").length
  end

  def self.max_token_length(html_fragment)
    html_fragment.split(/\s+/).map { |t| plain_length(t) }.max || 0
  end

  def self.insert_wbr(html_fragment)
    parts = html_fragment.split(/(#{ENTITY_RE})/)
    out = +""

    parts.each_with_index do |part, idx|
      next if part.empty?

      if part.match?(/\A#{ENTITY_RE}\z/)
        out << part
        # Permite quebra após &amp; (ex.: query strings) quando precedido por alnum e seguido por texto
        if part == "&amp;" && out.sub(/&amp;\z/, "").match?(/[[:alnum:]]\z/)
          next_part = parts[idx + 1]
          out << "<wbr>" if next_part && !next_part.empty? && !next_part.start_with?(" ", "\t", "\n")
        end
      else
        # Insere <wbr> após delimitadores naturais precedidos por alnum e seguidos por caractere não-espaço
        out << part.gsub(/(?<=[[:alnum:]])([\/_.\-:=?,\])]+)(?=\S)/, '\1<wbr>')
      end
    end

    out
  end

  def self.add_class(attrs, class_name)
    if attrs.match?(/\bclass\s*=\s*"([^"]*)"/i)
      attrs.sub(/\bclass\s*=\s*"([^"]*)"/i) do
        existing = Regexp.last_match(1)
        existing.split.include?(class_name) ? %(class="#{existing}") : %(class="#{existing} #{class_name}")
      end
    elsif attrs.match?(/\bclass\s*=\s*'([^']*)'/i)
      attrs.sub(/\bclass\s*=\s*'([^']*)'/i) do
        existing = Regexp.last_match(1)
        existing.split.include?(class_name) ? %(class='#{existing}') : %(class='#{existing} #{class_name}')
      end
    else
      %(#{attrs} class="#{class_name}")
    end
  end

  def self.process(html)
    html.gsub(SKIP_OR_CODE_RE) do |match|
      # Preserva <pre>, <script> e <style> intactos
      next match if Regexp.last_match(1)

      attrs = Regexp.last_match(2)
      inner = Regexp.last_match(3)

      # Ignora <code> que já contenha tags HTML internas
      next match if inner.include?("<")
      # Ignora tokens curtos (evita quebrar identificadores pequenos)
      next match if max_token_length(inner) < MIN_TOKEN_LEN

      wrapped = insert_wbr(inner)
      max_unbroken = wrapped.split(/(?:\s+|<wbr>)/).map { |chunk| plain_length(chunk) }.max || 0

      new_attrs = max_unbroken >= MIN_UNBROKEN_LEN ? add_class(attrs, "code-break-all") : attrs
      "<code#{new_attrs}>#{wrapped}</code>"
    end
  end
end

Jekyll::Hooks.register [:pages, :documents], :post_render, priority: :low do |item|
  next unless item.output_ext == ".html"
  next unless item.output&.include?("<code")

  item.output = InlineCodeWrap.process(item.output)
end
