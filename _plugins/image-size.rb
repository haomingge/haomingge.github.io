#!/usr/bin/env ruby
#
# Tell the size of the local images in posts and tabs. The theme keeps the place free for an image
# whose size is known (see `_includes/refactor-content.html`), so the text does not move when it is loaded.

require 'cgi'

module ImageSize
  module_function

  # [width, height] of a PNG, GIF, JPG or SVG file, without them if the file is broken or something else
  def of(file)
    data = File.binread(file, 1 << 20)

    case data
    when /\A\x89PNG/n then data[16, 8].to_s.unpack('N2')
    when /\AGIF8/n then data[6, 4].to_s.unpack('v2')
    when /\A\xFF\xD8/n then jpg(data)
    when /<svg/n
      size = %w[width height].map { |name| data[/<svg[^>]*\s#{name}="(\d+)(?:px)?"/n, 1].to_i }
      size unless size.include?(0)
    end
  end

  # the frame header is behind other segments, one of them may be a thumbnail
  def jpg(data)
    pos = 2

    while (length = data[pos + 2, 2]) && length.size == 2
      return data[pos + 5, 4].to_s.unpack('n2').reverse if data.getbyte(pos + 1).between?(0xC0, 0xC2)

      pos += 2 + length.unpack1('n')
    end
  end
end

Jekyll::Hooks.register :documents, :post_convert do |doc|

  doc.content = doc.content.gsub(/<img [^>]+>/) do |img|
    src = img[/\ssrc="([^":]+)"/, 1]
    file = File.join(doc.site.source, doc.data['img_path'].to_s, CGI.unescape(src.to_s))
    width, height = ImageSize.of(file) if src && File.file?(file)
    given = img[/\s(?:width|w)="([^"]+)"/, 1]

    next img unless width && height && (given.nil? || given.match?(/\A\d+\z/))

    # the style sheet has `height: auto`, so an image is always shown in its own proportions
    shown = (given || width).to_i
    img.gsub(/\s(?:width|height|w|h)="[^"]*"/, '')
       .sub('<img', %(<img width="#{shown}" height="#{shown * height / width}"))
  end

end
