/** @type {import('./_venera_.js')} */
class Lanraragi extends ComicSource {
    name = "Lanraragi"
    key = "lanraragi"
    version = "1.2.8"
    minAppVersion = "1.4.0"
    url = "https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/lanraragi.js"

    settings = {
        api: { title: "API", type: "input", default: "http://lrr.tvc-16.science" },
        apiKey: { title: "APIKEY", type: "input", default: "" },
        randomCount: { title: "Random Page Size", type: "input", default: "20" }
    }

    get baseUrl() { 
        const api = this.loadSetting('api') || this.settings.api.default

        return api.replace(/\/$/, '')
    }

    get headers() {
        const raw = (this.loadSetting('apiKey') || this.loadData('loginApiKey') || '').trim()
        const headers = {}
        if (raw) {
            headers.Authorization = "Bearer " + Convert.encodeBase64(Convert.encodeUtf8(raw))
        }
        return headers
    }

    // 临时的折中手段，app 尚不支持 api token 形式的授权判断（isLogged）
    account = {
      loginWithCookies: {
        fields: ["apiKey"],
        validate: async (cookies) => {
          const provided = (cookies && cookies.length > 0) ? String(cookies[0] || '').trim() : '';
          if (!provided) {
            return false;
          }
          const noKey = provided.toLowerCase() === 'none' || provided.toLowerCase() === 'guest';
          if (noKey) {
            this.deleteData("loginApiKey");
          } else {
            this.saveData("loginApiKey", provided);
          }
          try {
            await this._refreshCategories();
            return true;
          } catch (_) {
            if (!noKey) {
              this.deleteData("loginApiKey");
            }
            return false;
          }
        }
      },
      logout: () => {
        this.deleteData("account");
        this.deleteData("loginApiKey");
      }
    }

    _getStart(key, page) {
        if (page === 1) {
            this.saveData(key, 0)
            return 0
        }
        return Number(this.loadData(key) || 0)
    }

    _updateStart(key, returned) {
        const cur = Number(this.loadData(key) || 0)
        this.saveData(key, cur + (returned || 0))
    }

    // Parse various rating string/number formats and convert to 0-5 scale with 0.5 step
    _toStarsFromValue(v) {
        if (v === null || v === undefined) return null
        const s = String(v).trim()
        if (s.length === 0) return null

        // Support emoji star formats like '⭐⭐⭐' or '★★★' used by some Lanraragi setups
        if (s.includes('⭐') || s.includes('★')) {
            const count = (s.match(/⭐/g) || s.match(/★/g) || []).length
            if (count >= 0) return Math.max(0, Math.min(5, count))
        }

        // fraction like 7/10 or 3/5
        if (s.includes('/')) {
            const parts = s.split('/')
            const num = parseFloat(parts[0])
            const den = parseFloat(parts[1]) || 10
            if (!isNaN(num) && !isNaN(den) && den > 0) {
                const scaled = (num / den) * 5
                return Math.round(scaled * 2) / 2
            }
        }

        // percentage like 78%
        if (s.includes('%')) {
            const num = parseFloat(s.replace('%', ''))
            if (!isNaN(num)) {
                const scaled = (num / 100) * 5
                return Math.round(scaled * 2) / 2
            }
        }

        // plain number
        const n = parseFloat(s)
        if (isNaN(n)) return null
        // if number > 5 assume 10-point scale
        if (n > 5) {
            const scaled = n / 2
            return Math.round(scaled * 2) / 2
        }
        // else already 5-point or smaller
        return Math.round(n * 2) / 2
    }

    // Extract rating value from tags (tags can be comma-separated string or array)
    _extractRatingFromTags(tags) {
        if (!tags) return null
        let arr = []
        if (Array.isArray(tags)) {
            arr = tags
        } else {
            arr = String(tags).split(',').map(t => t.trim()).filter(Boolean)
        }
        for (const t of arr) {
            if (typeof t !== 'string') continue
            const low = t.toLowerCase()
            if (low.startsWith('rating:')) {
                const raw = t.slice('rating:'.length).trim()
                // emoji stars like '⭐⭐⭐' or '★★★'
                if (raw.includes('⭐') || raw.includes('★')) {
                    const count = (raw.match(/⭐/g) || raw.match(/★/g) || []).length
                    return String(count)
                }
                return raw
            }
        }
        return null
    }

    // Convert tags input (string comma-separated or array) to array of trimmed strings
    _tagsToArray(tags) {
        if (!tags) return []
        if (Array.isArray(tags)) return tags.map(t => String(t).trim()).filter(Boolean)
        return String(tags).split(',').map(t => t.trim()).filter(Boolean)
    }

    // Clean tags for list display: remove rating:, date_added:, URL-like and source: entries
    _cleanListTags(tags) {
        const arr = this._tagsToArray(tags)
        const out = []
        for (let t of arr) {
            if (typeof t !== 'string') continue
            const lt = t.toLowerCase()
            if (lt.startsWith('rating:')) continue
            if (lt.startsWith('date_added:')) continue
            if (t.includes('://')) continue
            if (lt.startsWith('source:')) continue
            out.push(t)
        }
        return out
    }

    _saveCategoriesData(data) {
        const list = Array.isArray(data) ? data : []
        this.saveData('categories', list)
        this.saveData('categories_ts', Date.now())
        const staticCats = list.filter(
            c => c && (c.search === "" || c.search === null || typeof c.search === 'undefined' || String(c.search).trim() === "")
        )
        this.saveData('favorites', staticCats)
        this.saveData('favorites_ts', Date.now())
        return { categories: list, favorites: staticCats }
    }

    async _refreshCategories() {
        const url = `${this.baseUrl}/api/categories`
        const res = await Network.get(url, this.headers)
        if (res.status !== 200) throw `Invalid status code: ${res.status}`
        let data = []
        try { data = JSON.parse(res.body) } catch (_) { data = [] }
        if (!Array.isArray(data)) data = []
        return this._saveCategoriesData(data)
    }

    async init() {
        try {
            await this._refreshCategories()
        } catch (_) {
            if (!Array.isArray(this.loadData('categories'))) {
                this.saveData('categories', [])
            }
        }
    }

    _getRandomCount() {
        const raw = this.loadSetting('randomCount')
        const n = parseInt(raw, 10)
        if (Number.isNaN(n)) return 20
        return Math.max(1, Math.min(100, n))
    }

    _parseArchiveItem(item, base) {
        let b = (base || '').replace(/\/$/, '')
        if (!/^https?:\/\//.test(b)) b = 'http://' + b
        const cover = `${b}/api/archives/${item.arcid}/thumbnail`
        const tagRating = this._extractRatingFromTags(item.tags)
        const stars = this._toStarsFromValue(tagRating ?? null)
        return new Comic({
            id: item.arcid,
            title: item.title || item.filename || item.arcid,
            subTitle: '',
            cover,
            tags: this._cleanListTags(item.tags),
            description: '页数: ' + (item.pagecount || '') + ' | 新: ' + (item.isnew || '') + ' | 扩展: ' + (item.extension || ''),
            stars
        })
    }

    _normalizeOptionValue(v, def) {
        if (v === undefined || v === null) return def
        let s = String(v).trim()
        if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
            try { s = String(JSON.parse(s)).trim() } catch (_) { s = s.slice(1, -1).trim() }
        }
        const dashIdx = s.indexOf('-')
        if (dashIdx > 0) {
            s = s.slice(0, dashIdx).trim()
        }
        return s || def
    }

    _normalizeBoolParam(v, def) {
        const s = this._normalizeOptionValue(v, def).toLowerCase()
        if (s === 'true' || s === '1') return 'true'
        if (s === 'false' || s === '0') return 'false'
        return def
    }

    async _fetchRandomComics({ page = 1, filter = '', newonly = null, untaggedonly = null, groupby = null, countOverride = null, seenKey = '_randomSeenIds' } = {}) {
        const base = (this.baseUrl || '').replace(/\/$/, '')
        const count = (typeof countOverride === 'number' && countOverride > 0)
            ? Math.min(100, Math.floor(countOverride))
            : this._getRandomCount()
        const qp = []
        const add = (k, v) => qp.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        add('count', count)
        if (filter) add('filter', filter)
        if (newonly !== null && newonly !== undefined) add('newonly', this._normalizeBoolParam(newonly, 'false'))
        if (untaggedonly !== null && untaggedonly !== undefined) add('untaggedonly', this._normalizeBoolParam(untaggedonly, 'false'))
        if (groupby !== null && groupby !== undefined) add('groupby_tanks', this._normalizeBoolParam(groupby, 'true'))
        add('_t', `${Date.now()}_${Math.floor(Math.random() * 1000000)}`)

        const url = `${base}/api/search/random?${qp.join('&')}`
        const res = await Network.get(url, { ...this.headers, 'cache-time': 'no' })
        if (res.status !== 200) throw `Invalid status code: ${res.status}`
        const data = JSON.parse(res.body)
        const list = Array.isArray(data.data) ? data.data : []

        if (page === 1 || !this[seenKey]) {
            this[seenKey] = new Set()
        }
        const seen = this[seenKey]
        let items = list.filter(item => item && item.arcid && !seen.has(item.arcid))
        if (items.length === 0 && list.length > 0) {
            items = list
        }
        for (const item of items) {
            if (item && item.arcid) seen.add(item.arcid)
        }

        const maxPage = list.length === 0
            ? page
            : (typeof data.recordsTotal === 'number'
                ? (data.recordsTotal <= count ? 1 : Math.max(page + 1, Math.ceil(data.recordsTotal / count)))
                : (list.length < count ? page : page + 1))

        return { comics: items.map(item => this._parseArchiveItem(item, base)), maxPage }
    }

    async _fetchPagedSearch({ page = 1, category = null, sortby = 'date_added', order = 'desc', pageSizeKey = 'search_page_size', bypassCache = false } = {}) {
        const base = (this.baseUrl || '').replace(/\/$/, '')
        const p = (typeof page === 'number' && page > 0) ? Math.floor(page) : 1
        const savedSize = Number(this.loadData(pageSizeKey) || 0)
        const start = p === 1 ? 0 : (savedSize > 0 ? (p - 1) * savedSize : 0)

        const qp = []
        const add = (k, v) => qp.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        if (category) add('category', category)
        add('sortby', sortby)
        add('order', order)
        add('start', String(start))

        const url = `${base}/api/search?${qp.join('&')}`
        const reqHeaders = bypassCache ? { ...this.headers, 'cache-time': 'no' } : this.headers
        const res = await Network.get(url, reqHeaders)
        if (res.status !== 200) throw `Invalid status code: ${res.status}`
        const data = JSON.parse(res.body)
        const list = Array.isArray(data.data) ? data.data : []

        const returned = list.length
        if (p === 1 && returned > 0) {
            this.saveData(pageSizeKey, returned)
        }
        const effectivePageSize = p === 1 ? (returned || 1) : (savedSize || returned || 1)
        const total = (typeof data.recordsFiltered === 'number' && data.recordsFiltered >= 0)
            ? data.recordsFiltered
            : (start + returned)
        const maxPage = Math.max(1, Math.ceil(total / effectivePageSize))

        return { comics: list.map(item => this._parseArchiveItem(item, base)), maxPage }
    }

    explore = [
        {
            title: "Lanraragi",
            type: "mixed",
            load: async (page) => {
                const currentPage = (typeof page === 'number' && page > 0) ? page : 1
                const data = []

                if (currentPage === 1) {
                    const previewCount = Math.min(this._getRandomCount(), 10)
                    const randomRes = await this._fetchRandomComics({
                        page: 1,
                        countOverride: previewCount,
                        seenKey: '_exploreRandomPreviewSeenIds',
                    })
                    data.push({
                        title: "随机浏览",
                        comics: randomRes.comics,
                        viewMore: "category:随机浏览@__random__",
                    })
                }

                const homeRes = await this._fetchPagedSearch({
                    page: currentPage,
                    sortby: 'date_added',
                    order: 'desc',
                    pageSizeKey: 'explore_home_page_size',
                    bypassCache: currentPage === 1,
                })

                if (currentPage === 1) {
                    data.push({
                        title: "首页",
                        comics: homeRes.comics,
                        viewMore: "category:首页@__home__",
                    })
                } else {
                    data.push(homeRes.comics)
                }

                return {
                    data,
                    maxPage: homeRes.maxPage,
                }
            },
        }
    ]

    category = {
        title: "Lanraragi",
        parts: [ { name: "ALL", type: "dynamic", loader: () => {
            const data = this.loadData('categories')
            if (!Array.isArray(data) || data.length === 0) throw 'Please check your API settings or categories.'
            const items = []
            for (const cat of data) {
                if (!cat) continue
                const id = cat.id ?? cat._id ?? cat.name
                const label = cat.name ?? String(id)
                try { items.push({ label, target: new PageJumpTarget({ page: 'category', attributes: { category: id, param: null } }) }) }
                catch (_) { items.push({ label, target: { page: 'category', attributes: { category: id, param: null } } }) }
            }
            return items
        } } ],
        enableRankingPage: false,
    }

    categoryComics = {
        optionList: [
            {
                label: "随机",
                showWhen: ["随机浏览"],
                options: [
                    "all-全部随机",
                    "batch1-换一批①",
                    "batch2-换一批②",
                    "batch3-换一批③",
                    "new-仅新漫画",
                    "untagged-仅未打标签",
                ],
            },
        ],
        load: async (category, param, options, page) => {
            const currentPage = (typeof page === 'number' && page > 0) ? page : 1
            if (param === '__random__' || category === '随机浏览') {
                const opt = Array.isArray(options) && options.length > 0 ? String(options[0]) : 'all'
                return await this._fetchRandomComics({
                    page: currentPage,
                    newonly: opt === 'new' ? 'true' : null,
                    untaggedonly: opt === 'untagged' ? 'true' : null,
                    seenKey: '_categoryRandomSeenIds_' + opt,
                })
            }
            if (param === '__home__' || category === '首页') {
                return await this._fetchPagedSearch({
                    page: currentPage,
                    sortby: 'date_added',
                    order: 'desc',
                    pageSizeKey: 'category_home_page_size',
                })
            }
            return await this._fetchPagedSearch({
                page: currentPage,
                category: category || '',
                sortby: 'date_added',
                order: 'desc',
                pageSizeKey: 'category_page_size_' + String(category || ''),
            })
        }
    }

    search = {
        load: async (keyword, options, page = 1) => {
            const base = (this.baseUrl || '').replace(/\/$/, '')
            const p = (typeof page === 'number' && Number.isFinite(page) && page > 0) ? Math.floor(page) : 1
            const kw = String(keyword || '').trim()

            const qp = []
            const add = (k, v) => qp.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
            const pick = (key, def) => this._normalizeOptionValue(options && options[key], def)

            const sortby = pick(0, 'title')
            const rawOrder = pick(1, 'asc').toLowerCase()
            const order = (rawOrder === 'asc' || rawOrder === 'desc') ? rawOrder : 'asc'
            const newonly = this._normalizeBoolParam(options && options[2], 'false')
            const untaggedonly = this._normalizeBoolParam(options && options[3], 'false')
            const groupby = this._normalizeBoolParam(options && options[4], 'true')

            if (sortby === 'random') {
                return await this._fetchRandomComics({
                    page: p,
                    filter: kw,
                    newonly,
                    untaggedonly,
                    groupby,
                    seenKey: '_searchRandomSeenIds',
                })
            }

            add('filter', kw)
            add('sortby', sortby)
            add('order', order)
            add('newonly', newonly)
            add('untaggedonly', untaggedonly)
            add('groupby_tanks', groupby)

            const pageSizeKey = `search_page_size_${sortby}_${order}_${newonly}_${untaggedonly}_${groupby}_${encodeURIComponent(kw)}`
            const savedSize = Number(this.loadData(pageSizeKey) || 0)
            const start = p === 1 ? 0 : (savedSize > 0 ? (p - 1) * savedSize : 0)
            add('start', String(start))

            const url = `${base}/api/search?${qp.join('&')}`
            const res = await Network.get(url, this.headers)
            if (res.status !== 200) throw `Invalid status code: ${res.status}`
            const data = JSON.parse(res.body)
            const list = Array.isArray(data.data) ? data.data : []

            const comics = list.map(item => this._parseArchiveItem(item, base))

            const returned = list.length
            if (p === 1 && returned > 0) {
                this.saveData(pageSizeKey, returned)
            }
            const effectivePageSize = p === 1 ? (returned || 1) : (savedSize || returned || 1)
            const total = (typeof data.recordsFiltered === 'number' && data.recordsFiltered >= 0)
                ? data.recordsFiltered
                : (start + returned)
            const maxPage = Math.max(1, Math.ceil(total / effectivePageSize))
            return { comics, maxPage }
        },
        loadNext: async (keyword, options, next) => {
            const page = (typeof next === 'number' && next > 0) ? next : 1
            return await this.search.load(keyword, options, page)
        },
        optionList: [
            { type: "select", options: ["title-按标题","date_added-最新添加","lastread-最近阅读","random-随机"], label: "sortby" },
            { type: "select", options: ["asc-升序","desc-降序"], label: "order" },
            { type: "select", options: ["false-全部","true-仅新"], label: "newonly" },
            { type: "select", options: ["false-全部","true-仅未打标签"], label: "untaggedonly" },
            { type: "select", options: ["true-启用","false-禁用"], label: "groupby_tanks" }
        ],
        enableTagsSuggestions: false,
    }

    favorites = {
        multiFolder: true,
        singleFolderForSingleComic: false,

        addOrDelFavorite: async (comicId, folderId, isAdding, favoriteId) => {
            const hdrs = this.headers || {}
            if (!hdrs || Object.keys(hdrs).length === 0) {
                throw 'API token required to modify favorites'
            }

            if (!folderId || String(folderId) === '-1') {
                throw 'Invalid folder id'
            }

            const base = (this.baseUrl || '').replace(/\/$/, '')
            const url = `${base}/api/categories/${folderId}/${comicId}`

            let res
            if (isAdding) {
                res = await Network.put(url, hdrs)
            } else {
                // remove
                res = await Network.delete(url, hdrs)
            }

            if (res.status !== 200 && res.status !== 204) throw `Invalid status code: ${res.status}`
            try { await this._refreshCategories() } catch (_) {}
            return 'ok'
        },

        loadFolders: async (comicId) => {
            let data = null
            try {
                const fresh = await this._refreshCategories()
                data = fresh.favorites
            } catch (_) {
                data = this.loadData('favorites')
            }

            const folders = {}
            const favorited = []
            const added = new Set()

            if (Array.isArray(data)) {
                for (const cat of data) {
                    if (!cat) continue
                    const id = String(cat.id ?? cat._id ?? cat.name)
                    const label = cat.name ?? id
                    folders[id] = label
                    if (comicId && Array.isArray(cat.archives) && cat.archives.some(a => String(a) === String(comicId))) {
                        added.add(id)
                    }
                }
            }

            if (comicId && added.size === 0) {
                try {
                    const info = await this.comic.loadInfo(comicId)
                    if (info && (info.isFavorite === true || info.isFavorite === 'true')) {
                        const infoFolders = Array.isArray(info.folders) ? info.folders.map(f => String(f)) : []
                        for (const f of infoFolders) {
                            for (const [fid, fname] of Object.entries(folders)) {
                                if (f === fid || f === fname) added.add(fid)
                            }
                        }
                    }
                    const tags = info.tags || {}
                    for (const k of Object.keys(tags)) {
                        if (String(k).toLowerCase() === 'category' && Array.isArray(tags[k])) {
                            for (const v of tags[k]) {
                                for (const [fid, fname] of Object.entries(folders)) {
                                    if (String(v) === fid || String(v) === fname) added.add(fid)
                                }
                            }
                        }
                    }
                } catch (_) {}
            }

            for (const fid of added) favorited.push(fid)
            return { folders, favorited }
        },

        addFolder: async (name) => {
            const hdrs = this.headers || {}
            if (!hdrs || Object.keys(hdrs).length === 0) {
                throw 'API token required to modify favorites'
            }
            const cleanName = String(name || '').trim()
            if (!cleanName) throw 'Folder name cannot be empty'
            const base = (this.baseUrl || '').replace(/\/$/, '')
            const url = `${base}/api/categories?name=${encodeURIComponent(cleanName)}`
            const res = await Network.put(url, hdrs)
            if (res.status !== 200 && res.status !== 201) throw `Invalid status code: ${res.status}`
            try { await this._refreshCategories() } catch (_) {}
            return 'ok'
        },

        deleteFolder: async (folderId) => {
            const hdrs = this.headers || {}
            if (!hdrs || Object.keys(hdrs).length === 0) {
                throw 'API token required to modify favorites'
            }
            if (!folderId) throw 'Invalid folder id'
            const base = (this.baseUrl || '').replace(/\/$/, '')
            const url = `${base}/api/categories/${encodeURIComponent(String(folderId))}`
            const res = await Network.delete(url, hdrs)
            if (res.status !== 200 && res.status !== 204) throw `Invalid status code: ${res.status}`
            try { await this._refreshCategories() } catch (_) {}
            return 'ok'
        },

        loadComics: async (page, folder) => {
            return await this.categoryComics.load(folder, null, [], (typeof page === 'number' && page > 0) ? page : 1)
        },
    }

    comic = {
        loadInfo: async (id) => {
            const url = `${this.baseUrl}/api/archives/${id}/metadata`
            const res = await Network.get(url, this.headers)
            if (res.status !== 200) throw `Invalid status code: ${res.status}`
            const data = JSON.parse(res.body)
            const cover = `${this.baseUrl}/api/archives/${id}/thumbnail`
                let flatTags = data.tags ? data.tags.split(',').map(t=>t.trim()).filter(Boolean) : []
                const rating = flatTags.find(t=>t.startsWith('rating:'))
                if (rating) flatTags = flatTags.filter(t=>!t.startsWith('rating:'))

                let uploadTime = null
                const dateTag = flatTags.find(t => t.startsWith('date_added:'))
                if (dateTag) {
                    uploadTime = dateTag.slice('date_added:'.length).trim()
                    flatTags = flatTags.filter(t => !t.startsWith('date_added:'))
                }

                const nsMap = new Map();
                const nonNs = []
                for (const t of flatTags) {
                    const idx = t.indexOf(':')
                    if (idx > 0) {
                        const ns = t.slice(0, idx)
                        const val = t.slice(idx + 1)
                        if (!nsMap.has(ns)) nsMap.set(ns, [])
                        nsMap.get(ns).push(val)
                    } else {
                        nonNs.push(t)
                    }
                }

                const tagsObj = {}
                for (const [k, v] of nsMap.entries()) {
                    tagsObj[k] = v
                }
                tagsObj['Tags'] = nonNs
                // Preserve special metadata fields
                tagsObj['Pages'] = [String(data.pagecount)]
                tagsObj['Extension'] = [data.extension]

                // Move any tag value that looks like a URL (contains '://') into description
                const urlEntries = []
                const skipKeys = new Set(['Extension', 'Pages'])
                for (const key of Object.keys(tagsObj)) {
                    if (skipKeys.has(key)) continue
                    const arr = tagsObj[key]
                    if (!Array.isArray(arr)) continue
                    const keep = []
                    for (const val of arr) {
                        if (typeof val !== 'string') { keep.push(val); continue }
                        // already a URL with scheme
                        if (val.includes('://')) {
                            urlEntries.push(val)
                            continue
                        }
                        // special-case 'source' namespace: may lack scheme, prepend https://
                        if (String(key).toLowerCase() === 'source') {
                            let corrected = val
                            if (corrected.startsWith('//')) corrected = 'https:' + corrected
                            else if (!/^https?:\/\//i.test(corrected)) corrected = 'https://' + corrected
                            urlEntries.push(corrected)
                            continue
                        }
                        // otherwise keep the tag
                        keep.push(val)
                    }
                    tagsObj[key] = keep
                }

                let summary = data.summary || ''
                if (urlEntries.length) {
                    if (summary) summary += '\n'
                    summary += '关联：' + urlEntries.join(', ')
                }

                let isFavorite = false
                let folders = []
                try {
                    const catUrl = `${this.baseUrl}/api/archives/${id}/categories`
                    const catRes = await Network.get(catUrl, this.headers)
                    if (catRes.status === 200) {
                        let catData = []
                        try { catData = JSON.parse(catRes.body) } catch (_) { catData = [] }

                        // Normalize common response shapes. Prefer explicit `categories` array.
                        if (catData && typeof catData === 'object') {
                            if (Array.isArray(catData.categories)) catData = catData.categories
                            else if (Array.isArray(catData.data)) catData = catData.data
                            else if (!Array.isArray(catData)) catData = []
                        }

                        if (Array.isArray(catData) && catData.length > 0) {
                            // Find categories that actually contain this archive id in their `archives` list
                            const matched = []
                            for (const c of catData) {
                                const archives = Array.isArray(c.archives) ? c.archives : []
                                if (Array.isArray(archives) && archives.some(a => String(a) === String(id))) {
                                    matched.push(c)
                                }
                            }

                            if (matched.length > 0) {
                                isFavorite = true
                                folders = matched.map(c => String(c.id ?? c._id ?? c.name ?? c))
                            }
                        }
                    }
                } catch (_) { /* ignore category detection errors */ }

                const chapters = new Map(); chapters.set(id, data.title || 'Local manga')
                let stars = this._toStarsFromValue((rating ? rating.replace('rating:', '') : null))
                // Ensure details page always has a numeric star value (0 if no rating),
                // otherwise UI may not allow submitting a rating.
                if (stars === null || stars === undefined) stars = 0
                return {
                    title: data.title || data.filename || id,
                    cover,
                    description: summary,
                    uploadTime: uploadTime,
                    tags: tagsObj,
                    stars,
                    chapters,
                    isFavorite: isFavorite,
                    folders: folders
                }
        },
        loadThumbnails: async (id, next) => {
            const metaUrl = `${this.baseUrl}/api/archives/${id}/metadata`
            const res = await Network.get(metaUrl, this.headers)
            if (res.status !== 200) throw `Invalid status code: ${res.status}`
            const data = JSON.parse(res.body)
            const pagecount = data.pagecount || 1
            const thumbnails = []
            for (let i = 1; i <= pagecount; i++) thumbnails.push(`${this.baseUrl}/api/archives/${id}/thumbnail?page=${i}`)
            return { thumbnails, next: null }
        },
        starRating: async (id, rating) => {
            // Only allow when API token (headers) is provided
            const hdrs = this.headers || {}
            if (!hdrs || Object.keys(hdrs).length === 0) {
                throw 'API token required to submit rating'
            }

            // Fetch current metadata to preserve other tags
            const metaUrl = `${this.baseUrl}/api/archives/${id}/metadata`
            const getRes = await Network.get(metaUrl, hdrs)
            if (getRes.status !== 200) throw `Invalid status code: ${getRes.status}`
            let data = {}
            try { data = JSON.parse(getRes.body) } catch (_) { data = {} }

            let tagsArr = []
            if (data.tags) tagsArr = String(data.tags).split(',').map(t => t.trim()).filter(Boolean)

            // remove existing rating tags
            tagsArr = tagsArr.filter(t => !(typeof t === 'string' && t.toLowerCase().startsWith('rating:')))

            // if rating > 0, add emoji rating tag
            if (rating > 0) {
                const starsStr = '⭐'.repeat(rating / 2)
                tagsArr.push(`rating:${starsStr}`)
            }

            const tagsStr = tagsArr.join(', ')
            const body = `tags=${encodeURIComponent(tagsStr)}`
            const putUrl = `${this.baseUrl}/api/archives/${id}/metadata`
            const putRes = await Network.put(putUrl, Object.assign({}, hdrs, { 'Content-Type': 'application/x-www-form-urlencoded' }), body)
            if (putRes.status !== 200 && putRes.status !== 204) throw `Invalid status code: ${putRes.status}`
            return 'ok'
        },
        loadEp: async (comicId, epId) => {
            const base = (this.baseUrl || '').replace(/\/$/, '')
            const url = `${base}/api/archives/${comicId}/files?force=false`
            const res = await Network.get(url, this.headers)
            if (res.status !== 200) throw `Invalid status code: ${res.status}`
            const data = JSON.parse(res.body)
            const images = (data.pages || []).map(p => {
                if (!p) return null
                const s = String(p)
                if (/^https?:\/\//i.test(s)) return s
                return `${base}${s.startsWith('/') ? s : '/' + s}`
            }).filter(Boolean)
            return { images }
        },
        onImageLoad: (url, comicId, epId) => {
            return {
                headers: this.headers
            }
        },
        onThumbnailLoad: (url) => {
            return {
                headers: this.headers
            }
        },
        // likeComic: async (id, isLike) => {},
        // loadComments: async (comicId, subId, page, replyTo) => {},
        // sendComment: async (comicId, subId, content, replyTo) => {},
        // likeComment: async (comicId, subId, commentId, isLike) => {},
        // voteComment: async (id, subId, commentId, isUp, isCancel) => {},
        // idMatch: null,
        onClickTag: (namespace, tag) => {
            // Pages 和 Extension 不可点击
            const ns = namespace ? String(namespace) : ''
            const nsLower = ns.toLowerCase()
            if (nsLower === 'pages' || nsLower === 'extension') return null

            // always return a search for namespace:tag; if namespace missing, just tag
            let t = String(tag)
            if (t.includes(' ')) t = `"${t}"`
            const keyword = ns ? `${ns}:${t}` : t
            return { action: 'search', keyword: keyword, param: null }
        },
        // link: { domains: ['example.com'], linkToId: (url) => null },
        enableTagsTranslate: true,
    }

    translation = {
        'zh_CN': {
            "language": "语言",
            "artist": "画师",
            "male": "男性",
            "female": "女性",
            "mixed": "混合",
            "other": "其它",
            "parody": "原作",
            "character": "角色",
            "group": "团队",
            "cosplayer": "Coser",
            "reclass": "重新分类",
            "uploader": "上传者",
            "Languages": "语言",
            "Artists": "画师",
            "Characters": "角色",
            "Groups": "团队",
            "Tags": "标签",
            "Parodies": "原作",
            "Categories": "分类",
            "Category": "分类",
            "series": "系列",
            "Series": "系列",
            "Pages": "页数",
            "Extension": "文件类型",
            "Random Page Size": "随机浏览每页数量",
            "随机浏览": "随机浏览",
            "首页": "首页",
        },
        'en_US': {
            "language": "Language",
            "artist": "Artist",
            "male": "Male",
            "female": "Female",
            "mixed": "Mixed",
            "other": "Other",
            "parody": "Parody",
            "character": "Character",
            "group": "Group",
            "cosplayer": "Cosplayer",
            "reclass": "Reclass",
            "uploader": "Uploader",
            "Languages": "Languages",
            "Artists": "Artists",
            "Characters": "Characters",
            "Groups": "Groups",
            "Tags": "Tags",
            "Parodies": "Parodies",
            "Categories": "Categories",
            "Category": "Category",
            "series": "Series",
            "Series": "Series",
            "Pages": "Pages",
            "Extension": "Extension",
            "Random Page Size": "Random Page Size",
            "随机浏览": "Random",
            "首页": "Home",
        }
    }
}
