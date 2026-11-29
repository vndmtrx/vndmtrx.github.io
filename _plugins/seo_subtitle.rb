# frozen_string_literal: true

Jekyll::Hooks.register :site, :post_read do |site|
  site.posts.docs.each do |post|
    if (post.data["description"].nil? || post.data["description"].to_s.strip.empty?) &&
       !post.data["subtitle"].to_s.strip.empty?
      post.data["description"] = post.data["subtitle"]
    end
  end

  site.pages.each do |page|
    next unless page.data["layout"] == "serie"
    next unless page.data["description"].nil? || page.data["description"].to_s.strip.empty?

    series_key = page.data["series_key"]
    series_data = site.data.dig("series", series_key)
    if series_data && !series_data["description"].to_s.strip.empty?
      page.data["description"] = series_data["description"]
    end
  end
end
