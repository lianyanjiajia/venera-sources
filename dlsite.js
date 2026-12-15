class DLsiteManiax extends ComicSource {
  name = "DLsite 同人(漫画/CG)";

  key = "dlsite";

  version = "1.0.2";

  minAppVersion = "1.4.6";

  url = "https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/dlsite.js";

  _sampleCache = new Map();

  static UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

  static BASE_HEADERS = {
    "User-Agent": DLsiteManiax.UA,
    Cookie: "adultchecked=1; locale=ja-jp",
    "Accept-Language": "ja,zh-CN;q=0.9,en;q=0.8",
    Referer: "https://www.dlsite.com/maniax/",
  };

  init() {}

  _decodeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#0*39;|&#x0*27;/gi, "'")
      .replace(/&nbsp;/gi, " ")
      .replace(/&#(\d+);/g, (_, code) => {
        const n = Number(code);
        return Number.isFinite(n) ? String.fromCodePoint(n) : _;
      })
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
        const n = parseInt(hex, 16);
        return Number.isFinite(n) ? String.fromCodePoint(n) : _;
      });
  }

  _stripHtml(str) {
    if (!str) return "";
    return this._decodeHtml(
      String(str)
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(p|div|li|tr)>/gi, "\n")
        .replace(/<[^>]+>/g, "")
    )
      .replace(/\r\n?/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  _normalizeImgUrl(url) {
    if (!url) return "";
    const trimmed = String(url).trim().replace(/\\\//g, "/");
    if (!trimmed) return "";
    if (trimmed.startsWith("//")) return "https:" + trimmed;
    if (trimmed.startsWith("/")) return "https://www.dlsite.com" + trimmed;
    return trimmed;
  }

  _normalizeRj(id) {
    const m = String(id || "").match(/RJ\d{6,8}/i);
    return m ? m[0].toUpperCase() : String(id || "").trim().toUpperCase();
  }

  _fallbackCoverUrl(rj) {
    const m = String(rj || "").match(/^RJ(\d{6,8})$/i);
    if (!m) return "";
    const digits = m[1];
    const num = parseInt(digits, 10);
    const bucket = String(Math.ceil(num / 1000) * 1000).padStart(
      digits.length,
      "0"
    );
    return `https://img.dlsite.jp/modpub/images2/work/doujin/RJ${bucket}/${rj.toUpperCase()}_img_main.jpg`;
  }

  /**
   * 去除 DLsite 标题首尾常见的促销/格式装饰括号，保留便于全源聚合搜索的纯标题
   * @param {string} rawTitle
   * @returns {string}
   */
  _cleanTitle(rawTitle) {
    const original = String(rawTitle || "").trim();
    if (!original) return "";

    const promoKeywords =
      /(?:OFF|％|%|割引|セール|期間\s*限定|限定|新作|先行|特典|フルカラー|モノクロ|デジタル|電子|描き下ろし|書き下ろし|高画質|無修正|修正|完全版|特装版|合本|総集編|パック|セット|無料|体験版|体験|AI|動画|ボイス|音声|バイノーラル|ASMR|CG|漫画|マンガ|同人|集|ページ|\d+P|話|円|ポイント|還元|記念|版)/i;

    let title = original;
    let changed = true;
    while (changed) {
      changed = false;
      const lead = title.match(/^\s*(【([^】]*)】|\[([^\]]*)\])\s*/);
      if (lead) {
        const inner = (lead[2] ?? lead[3] ?? "").trim();
        if (promoKeywords.test(inner) || (lead[1].startsWith("[") && inner.length <= 24)) {
          title = title.slice(lead[0].length);
          changed = true;
          continue;
        }
      }
      const trail = title.match(/\s*(【([^】]*)】|\[([^\]]*)\])\s*$/);
      if (trail) {
        const inner = (trail[2] ?? trail[3] ?? "").trim();
        if (promoKeywords.test(inner) || (trail[1].startsWith("[") && inner.length <= 24)) {
          title = title.slice(0, title.length - trail[0].length);
          changed = true;
        }
      }
    }

    title = title.replace(/^[\s\-~:：/／・]+|[\s\-~:：/／・]+$/g, "").trim();
    return title || original;
  }

  _buildFsrUrl({
    workType = "ALL",
    order = "release_d",
    page = 1,
    keyword = "",
    maker = "",
    creator = "",
    genre = "",
  }) {
    let url =
      "https://www.dlsite.com/maniax/fsr/=/language/jp/sex_category%5B0%5D/male/work_category%5B0%5D/doujin";
    if (workType === "MNG") {
      url += "/work_type%5B0%5D/MNG";
    } else if (workType === "ICG") {
      url += "/work_type%5B0%5D/ICG";
    } else {
      url += "/work_type%5B0%5D/MNG/work_type%5B1%5D/ICG";
    }
    if (maker) {
      url += `/keyword_maker_name/${encodeURIComponent(`"${maker}"`)}`;
    }
    if (creator) {
      url += `/keyword_creater/${encodeURIComponent(`"${creator}"`)}`;
    }
    if (genre) {
      url += `/genre%5B0%5D/${encodeURIComponent(genre)}`;
    }
    if (keyword) {
      url += `/keyword/${encodeURIComponent(keyword)}`;
    }
    url += `/order/${encodeURIComponent(order || "release_d")}/per_page/30/page/${page}`;
    return url;
  }

  async _fetchText(url) {
    const res = await Network.get(url, DLsiteManiax.BASE_HEADERS);
    if (res.status !== 200) {
      throw new Error(`HTTP ${res.status}: ${url}`);
    }
    return res.body;
  }

  _extractCoverFromBlock(block, rj) {
    const mainMatch = block.match(
      /(\/\/img\.dlsite\.jp\/modpub\/images2\/[^'"\\\s<>]+_img_main\.(?:jpg|webp|png))/i
    );
    if (mainMatch) {
      return this._normalizeImgUrl(mainMatch[1]);
    }
    const thumbMatch = block.match(
      /(\/\/img\.dlsite\.jp\/resize\/images2\/[^'"\\\s<>]+_img_main_240x240\.(?:webp|jpg|png))/i
    );
    if (thumbMatch) {
      return this._normalizeImgUrl(thumbMatch[1]);
    }
    return this._fallbackCoverUrl(rj);
  }

  _parseFsrHtml(html, currentPage = 1) {
    const comics = [];
    const seen = new Set();
    const parts = html.split(/<li[^>]*data-component="search-result-item"/i);

    for (let i = 1; i < parts.length; i++) {
      const chunk = parts[i];
      const rjMatch =
        chunk.match(/data-list_item_product_id="(RJ\d{6,8})"/i) ||
        chunk.match(/product_id\/(RJ\d{6,8})\.html/i);
      if (!rjMatch) continue;
      const id = rjMatch[1].toUpperCase();
      if (seen.has(id)) continue;
      seen.add(id);

      const titleMatch =
        chunk.match(
          /data-component="search-result-title-link"[^>]*title="([^"]+)"/i
        ) ||
        chunk.match(
          /data-component="search-result-title-link"[^>]*>([\s\S]*?)<\/a>/i
        ) ||
        chunk.match(/<dt class="work_name">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i);
      const title = titleMatch ? this._stripHtml(titleMatch[1]) : id;

      const circleMatch = chunk.match(
        /<dd class="maker_name">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i
      );
      const circle = circleMatch ? this._stripHtml(circleMatch[1]) : "";

      const authorMatches = [
        ...chunk.matchAll(
          /<span class="author">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/gi
        ),
      ].map((m) => this._stripHtml(m[1]));
      const authors = authorMatches.filter(Boolean).join(" / ");

      const typeMatch = chunk.match(
        /<div class="work_category[^"]*">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i
      );
      const workTypeText = typeMatch ? this._stripHtml(typeMatch[1]) : "";

      const priceMatch = chunk.match(
        /<span class="work_price_base">([\s\S]*?)<\/span>/i
      );
      const price = priceMatch ? this._stripHtml(priceMatch[1]) : "";

      const discountMatch = chunk.match(
        /<span class="icon_lead_01 type_sale">([\s\S]*?)<\/span>/i
      );
      const discount = discountMatch ? this._stripHtml(discountMatch[1]) : "";

      const dlMatch = chunk.match(
        /<span class="_dl_count_[^"]*">([\s\S]*?)<\/span>/i
      );
      const dlCount = dlMatch ? this._stripHtml(dlMatch[1]) : "";

      const cover = this._extractCoverFromBlock(chunk, id);
      const subTitle = authors
        ? circle
          ? `${circle} / ${authors}`
          : authors
        : circle;

      comics.push(
        new Comic({
          id,
          title,
          subTitle,
          cover,
          tags: [workTypeText, id, discount].filter(Boolean),
          description: [
            price ? `${price}円` : "",
            dlCount ? `销量 ${dlCount}` : "",
          ]
            .filter(Boolean)
            .join(" · "),
        })
      );
    }

    let maxPage = currentPage;
    const countMatch = html.match(/"count"\s*:\s*(\d+)/);
    if (countMatch) {
      maxPage = Math.max(1, Math.ceil(Number(countMatch[1]) / 30));
    } else {
      const pageNums = [...html.matchAll(/\/page\/(\d+)/g)].map((m) =>
        Number(m[1])
      );
      if (pageNums.length > 0) {
        maxPage = Math.max(currentPage, ...pageNums);
      } else if (comics.length >= 30) {
        maxPage = currentPage + 1;
      }
    }

    return { comics, maxPage };
  }

  _parseRankingHtml(html) {
    const comics = [];
    const seen = new Set();
    const parts = html.split(/<div class="work_thumb">/i);

    for (let i = 1; i < parts.length; i++) {
      const block = parts[i];
      const rjMatch = block.match(/product_id\/(RJ\d{6,8})\.html/i);
      if (!rjMatch) continue;
      const id = rjMatch[1].toUpperCase();
      if (seen.has(id)) continue;
      seen.add(id);

      const titleMatch = block.match(
        /<dt class="work_name">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i
      );
      const title = titleMatch ? this._stripHtml(titleMatch[1]) : id;

      const circleMatch = block.match(
        /<dd class="maker_name">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i
      );
      const circle = circleMatch ? this._stripHtml(circleMatch[1]) : "";

      const authors = [
        ...block.matchAll(
          /<span class="author">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/gi
        ),
      ]
        .map((m) => this._stripHtml(m[1]))
        .filter(Boolean);

      const typeMatch = block.match(/<div class="work_category[^"]*">([^<]+)/i);
      const workTypeText = typeMatch ? this._stripHtml(typeMatch[1]) : "";

      const cover = this._extractCoverFromBlock(block, id);
      const subTitle = authors.length
        ? circle
          ? `${circle} / ${authors.join("、")}`
          : authors.join("、")
        : circle;

      comics.push(
        new Comic({
          id,
          title,
          subTitle,
          cover,
          tags: [workTypeText, id].filter(Boolean),
          description: `第 ${comics.length + 1} 名`,
        })
      );
    }

    return { comics, maxPage: 1 };
  }

  _extractCreators(creaters) {
    const names = [];
    const seen = new Set();
    if (!creaters || typeof creaters !== "object") return names;
    const priorityKeys = [
      "created_by",
      "illust_by",
      "scenario_by",
      "voice_by",
      "others",
    ];
    const allKeys = [
      ...priorityKeys,
      ...Object.keys(creaters).filter((k) => !priorityKeys.includes(k)),
    ];
    for (const key of allKeys) {
      const list = creaters[key];
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        const name =
          item && typeof item === "object"
            ? String(item.name || "").trim()
            : String(item || "").trim();
        if (name && !seen.has(name)) {
          seen.add(name);
          names.push(name);
        }
      }
    }
    return names;
  }

  async _fetchProductDetail(rj) {
    const apiUrl = `https://www.dlsite.com/maniax/api/=/product.json?workno=${encodeURIComponent(
      rj
    )}`;
    const body = await this._fetchText(apiUrl);
    const arr = JSON.parse(body);
    if (!Array.isArray(arr) || arr.length === 0) {
      throw new Error(`未找到作品 ${rj}`);
    }
    return arr[0];
  }

  explore = [
    {
      title: "DLsite 同人",
      type: "multiPartPage",
      load: async (page) => {
        const sections = [
          {
            title: "最新同人漫画",
            viewMore: "category:同人漫画 (MNG)@MNG",
            load: async () => {
              const html = await this._fetchText(
                this._buildFsrUrl({ workType: "MNG", order: "release_d", page: 1 })
              );
              return this._parseFsrHtml(html, 1).comics;
            },
          },
          {
            title: "最新同人CG",
            viewMore: "category:同人CG (ICG)@ICG",
            load: async () => {
              const html = await this._fetchText(
                this._buildFsrUrl({ workType: "ICG", order: "release_d", page: 1 })
              );
              return this._parseFsrHtml(html, 1).comics;
            },
          },
          {
            title: "漫画排行榜",
            viewMore: "category:漫画排行榜@rank_comic",
            load: async () => {
              const html = await this._fetchText(
                "https://www.dlsite.com/maniax/ranking/day?category=comic"
              );
              return this._parseRankingHtml(html).comics;
            },
          },
          {
            title: "CG排行榜",
            viewMore: "category:CG排行榜@rank_cg",
            load: async () => {
              const html = await this._fetchText(
                "https://www.dlsite.com/maniax/ranking/day?category=cg"
              );
              return this._parseRankingHtml(html).comics;
            },
          },
        ];

        const settled = await Promise.allSettled(sections.map((s) => s.load()));
        const parts = [];
        let firstErr = null;
        for (let i = 0; i < settled.length; i++) {
          const r = settled[i];
          if (r.status === "fulfilled") {
            const list = Array.isArray(r.value) ? r.value.slice(0, 12) : [];
            if (list.length > 0) {
              parts.push({
                title: sections[i].title,
                comics: list,
                viewMore: sections[i].viewMore,
              });
            }
          } else if (!firstErr) {
            firstErr = r.reason;
          }
        }
        if (parts.length === 0) {
          throw firstErr || new Error("未能加载 DLsite 分区列表");
        }
        return parts;
      },
    },
  ];

  category = {
    title: "DLsite 同人",
    parts: [
      {
        name: "分区",
        type: "fixed",
        categories: ["同人漫画 (MNG)", "同人CG (ICG)", "漫画 + CG"],
        itemType: "category",
        categoryParams: ["MNG", "ICG", "ALL"],
      },
      {
        name: "排行榜",
        type: "fixed",
        categories: ["漫画排行榜", "CG排行榜"],
        itemType: "category",
        categoryParams: ["rank_comic", "rank_cg"],
      },
    ],
    enableRankingPage: true,
  };

  categoryComics = {
    optionList: [
      {
        label: "排序",
        showWhen: ["同人漫画 (MNG)", "同人CG (ICG)", "漫画 + CG"],
        options: [
          "release_d-最新发售",
          "trend-热门人气",
          "dl_d-销量最高",
          "rate_d-评分最高",
          "review_d-评价最多",
          "price-价格最低",
        ],
      },
      {
        label: "榜单时段",
        showWhen: ["漫画排行榜", "CG排行榜"],
        options: [
          "day-24小时",
          "week-7天",
          "month-30天",
          "year-年度",
          "total-总榜",
        ],
      },
    ],
    load: async (category, param, options, page) => {
      const p = typeof page === "number" && page > 0 ? Math.floor(page) : 1;
      if (param === "rank_comic" || category === "漫画排行榜") {
        const period =
          Array.isArray(options) && options[0] ? String(options[0]) : "day";
        const url = `https://www.dlsite.com/maniax/ranking/${encodeURIComponent(
          period
        )}?category=comic`;
        const html = await this._fetchText(url);
        return this._parseRankingHtml(html);
      }
      if (param === "rank_cg" || category === "CG排行榜") {
        const period =
          Array.isArray(options) && options[0] ? String(options[0]) : "day";
        const url = `https://www.dlsite.com/maniax/ranking/${encodeURIComponent(
          period
        )}?category=cg`;
        const html = await this._fetchText(url);
        return this._parseRankingHtml(html);
      }

      const workType = ["MNG", "ICG", "ALL"].includes(param) ? param : "ALL";
      const order =
        Array.isArray(options) && options[0] ? String(options[0]) : "release_d";
      const url = this._buildFsrUrl({ workType, order, page: p });
      const html = await this._fetchText(url);
      return this._parseFsrHtml(html, p);
    },
    ranking: {
      options: [
        "day_comic-漫画日榜",
        "week_comic-漫画周榜",
        "month_comic-漫画月榜",
        "day_cg-CG日榜",
        "week_cg-CG周榜",
        "month_cg-CG月榜",
        "total_comic-漫画总榜",
        "total_cg-CG总榜",
      ],
      load: async (option, page) => {
        const [period, cat] = String(option || "day_comic").split("_");
        const url = `https://www.dlsite.com/maniax/ranking/${encodeURIComponent(
          period || "day"
        )}?category=${encodeURIComponent(cat || "comic")}`;
        const html = await this._fetchText(url);
        return this._parseRankingHtml(html);
      },
    },
  };

  search = {
    load: async (keyword, options, page) => {
      const unwrapOption = (val, def) => {
        if (val === undefined || val === null) return def;
        let s = String(val).trim();
        if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
          try {
            s = String(JSON.parse(s)).trim();
          } catch (_) {
            s = s.slice(1, -1).trim();
          }
        }
        return s || def;
      };
      const p = typeof page === "number" && page > 0 ? Math.floor(page) : 1;
      const workType = unwrapOption(Array.isArray(options) ? options[0] : null, "ALL");
      const order = unwrapOption(Array.isArray(options) ? options[1] : null, "trend");
      const raw = String(keyword || "").trim();

      let maker = "";
      let creator = "";
      let genre = "";
      let kw = raw;

      if (raw.startsWith("maker:")) {
        maker = raw.slice(6).trim();
        kw = "";
      } else if (raw.startsWith("creator:")) {
        creator = raw.slice(8).trim();
        kw = "";
      } else if (raw.startsWith("genre:")) {
        genre = raw.slice(6).trim();
        kw = "";
      }

      const url = this._buildFsrUrl({
        workType,
        order,
        page: p,
        keyword: kw,
        maker,
        creator,
        genre,
      });
      const html = await this._fetchText(url);
      return this._parseFsrHtml(html, p);
    },
    optionList: [
      {
        type: "select",
        options: ["ALL-漫画 + CG", "MNG-仅同人漫画", "ICG-仅同人CG"],
        label: "作品类型",
      },
      {
        type: "select",
        options: [
          "trend-热门人气",
          "release_d-最新发售",
          "dl_d-销量最高",
          "rate_d-评分最高",
          "review_d-评价最多",
        ],
        label: "排序",
      },
    ],
  };

  comic = {
    loadInfo: async (id) => {
      const rj = this._normalizeRj(id);
      const p = await this._fetchProductDetail(rj);

      let ajaxInfo = null;
      try {
        const ajaxRes = await Network.get(
          `https://www.dlsite.com/maniax/product/info/ajax?product_id=${encodeURIComponent(
            rj
          )}`,
          DLsiteManiax.BASE_HEADERS
        );
        if (ajaxRes.status === 200) {
          const parsed = JSON.parse(ajaxRes.body);
          ajaxInfo = parsed && parsed[rj] ? parsed[rj] : null;
        }
      } catch (_) {}

      const rawTitle = String(p.work_name || rj).trim();
      const cleanedTitle = this._cleanTitle(rawTitle);
      const seriesTitle = String(p.title_name || "").trim();
      const circle = String(p.maker_name || "").trim();
      const creators = this._extractCreators(p.creaters);
      const workTypeText = String(
        p.work_type_string || (p.work_type === "MNG" ? "マンガ" : "CG・イラスト")
      ).trim();

      const tags = new Map();

      const titleTags = [];
      for (const t of [cleanedTitle, rawTitle, seriesTitle]) {
        if (t && !titleTags.includes(t)) {
          titleTags.push(t);
        }
      }
      if (titleTags.length) {
        tags.set("标题", titleTags);
      }

      tags.set("RJ号", [rj]);

      if (circle) {
        tags.set("社团", [circle]);
      }

      if (creators.length) {
        tags.set("画师/作者", creators);
      }

      if (workTypeText) {
        tags.set("类型", [workTypeText]);
      }

      const genreNames = Array.isArray(p.genres)
        ? p.genres.map((g) => (g && g.name ? String(g.name).trim() : "")).filter(Boolean)
        : [];
      if (genreNames.length) {
        tags.set("标签", genreNames);
      }

      const cover =
        this._normalizeImgUrl(p.image_main && p.image_main.url) ||
        this._fallbackCoverUrl(rj);
      const samples = Array.isArray(p.image_samples)
        ? p.image_samples
            .map((s) => this._normalizeImgUrl(s && s.url))
            .filter(Boolean)
        : [];
      const epImages = samples.length ? samples : cover ? [cover] : [];
      this._sampleCache.set(rj, epImages);

      const priceVal =
        ajaxInfo && ajaxInfo.price !== undefined ? ajaxInfo.price : p.price;
      const officialPrice =
        ajaxInfo && ajaxInfo.official_price !== undefined
          ? ajaxInfo.official_price
          : p.official_price;
      const discountRate =
        ajaxInfo && ajaxInfo.discount_rate
          ? ajaxInfo.discount_rate
          : p.discount_rate;
      const dlCount =
        ajaxInfo && ajaxInfo.dl_count !== undefined ? ajaxInfo.dl_count : null;
      const rateAvg =
        ajaxInfo && ajaxInfo.rate_average_2dp
          ? Number(ajaxInfo.rate_average_2dp)
          : p.rate_average_star
          ? Number(p.rate_average_star) / 10
          : null;
      const rateCount =
        ajaxInfo && ajaxInfo.rate_count !== undefined
          ? ajaxInfo.rate_count
          : null;

      let priceText = "";
      if (priceVal !== undefined && priceVal !== null) {
        priceText = `${priceVal}円`;
        if (officialPrice && Number(officialPrice) > Number(priceVal)) {
          priceText += ` (原价 ${officialPrice}円${
            discountRate ? ` / -${discountRate}%` : ""
          })`;
        }
      }

      const summaryParts = [
        rj,
        workTypeText,
        priceText,
        dlCount !== null ? `销量 ${dlCount}` : "",
        rateAvg !== null
          ? `评分 ${rateAvg}${rateCount !== null ? ` (${rateCount})` : ""}`
          : "",
        `官方试阅 ${epImages.length} 张`,
      ].filter(Boolean);

      const synopsis = this._stripHtml(p.intro_s || p.intro || "");
      const description = [
        summaryParts.join(" · "),
        "提示：长按上方「标题 / 社团 / 画师/作者 / RJ号」标签即可复制，前往搜索页粘贴进行全源聚合搜索。",
        synopsis,
      ]
        .filter(Boolean)
        .join("\n\n");

      return new ComicDetails({
        title: rawTitle,
        subTitle: creators.length
          ? circle
            ? `${circle} / ${creators.join("、")}`
            : creators.join("、")
          : circle,
        cover,
        description,
        tags,
        thumbnails: epImages,
        maxPage: epImages.length,
        uploadTime: p.regist_date || "",
        stars: rateAvg,
        url: `https://www.dlsite.com/maniax/work/=/product_id/${rj}.html`,
      });
    },

    loadEp: async (comicId, epId) => {
      const rj = this._normalizeRj(comicId);
      let images = this._sampleCache.get(rj);
      if (!Array.isArray(images) || images.length === 0) {
        const p = await this._fetchProductDetail(rj);
        const samples = Array.isArray(p.image_samples)
          ? p.image_samples
              .map((s) => this._normalizeImgUrl(s && s.url))
              .filter(Boolean)
          : [];
        const cover =
          this._normalizeImgUrl(p.image_main && p.image_main.url) ||
          this._fallbackCoverUrl(rj);
        images = samples.length ? samples : cover ? [cover] : [];
        this._sampleCache.set(rj, images);
      }
      return { images };
    },

    onImageLoad: (url, comicId, epId) => {
      return {
        url,
        headers: {
          Referer: "https://www.dlsite.com/",
          "User-Agent": DLsiteManiax.UA,
        },
      };
    },

    onThumbnailLoad: (url) => {
      return {
        url,
        headers: {
          Referer: "https://www.dlsite.com/",
          "User-Agent": DLsiteManiax.UA,
        },
      };
    },

    onClickTag: (namespace, tag) => {
      if (namespace === "社团") {
        return {
          page: "search",
          attributes: {
            keyword: `maker:${tag}`,
          },
        };
      }
      if (namespace === "画师/作者") {
        return {
          page: "search",
          attributes: {
            keyword: `creator:${tag}`,
          },
        };
      }
      return {
        page: "search",
        attributes: {
          keyword: tag,
        },
      };
    },

    link: {
      domains: ["www.dlsite.com", "dlsite.com"],
      linkToId: (url) => {
        const m = String(url || "").match(/(RJ\d{6,8})/i);
        return m ? m[1].toUpperCase() : null;
      },
    },
  };
}
