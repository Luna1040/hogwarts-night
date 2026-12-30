const storageKey = 'hogwarts-night.edits.v1';
const kinds = { people: '人物', links: '关系', facts: '背景', places: '地点', scene: '现场补充', goods: '物品' };
const cleanText = text => typeof text === 'string' && !/[{}\0]/.test(text) ? text.trim() : '';

// The host may expand macros after retrieval. Validate even direct localStorage edits.
function readEdits() {
    const raw = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error();
    const edits = {};
    for (const [key, value] of Object.entries(raw)) {
        if (!/^(?:(?:people|places|scene|goods|facts)\|[^|{}]+|links\|[^|{}]+\|[^|{}]+)$/.test(key)) continue;
        const text = cleanText(value);
        if (text) edits[key] = text;
    }
    return edits;
}

export function getEdits() {
    try { return readEdits(); } catch { return {}; }
}

const normalize = s => s.toLowerCase().replace(/[·•・\s]/g, '');
function catalogRows(book) {
    const aliases = new Map((book.people || []).map(p => [p.n, p.a || []]));
    const rows = new Map();
    function add(kind, names, value, extra = []) {
        if (typeof value !== 'string') return;
        const key = [kind, ...names].join('|');
        const label = names.join('  ↔  ');
        const terms = [...names, ...extra].map(normalize);
        rows.set(key, { key, kind, label, terms, base: value.trim() });
    }
    for (const kind of ['people', 'facts', 'places', 'goods']) {
        for (const item of book[kind] || []) {
            add(kind, [item.n], item.d, item.a);
            if (kind === 'places') add('scene', [item.n], item.s ?? '', item.a);
        }
    }
    for (const [a, b, value] of book.links || []) {
        add('links', [a, b], value, [...(aliases.get(a) || []), ...(aliases.get(b) || [])]);
    }
    return rows;
}

function el(tag, text = '', cls = '') {
    const element = document.createElement(tag);
    element.className = cls;
    element.textContent = text;
    return element;
}
function button(label, action) {
    const b = el('button', label, 'menu_button');
    b.type = 'button';
    b.onclick = action;
    return b;
}

export function mountEditor(api, version) {
    function mount() {
        const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
        if (!host || document.getElementById('hogwarts-night-editor')) return;
        const open = button('霍格沃茨夜话 · 编辑资料', async () => {
            open.disabled = true;
            notice.textContent = '正在读取资料…';
            try {
                const res = await fetch(new URL('./catalog.json?v=' + version, import.meta.url));
                if (!res.ok) throw Error();
                const rows = catalogRows(await res.json());
                if (!rows.size) throw Error();
                notice.textContent = '';
                showEditor(rows);
            } catch {
                notice.textContent = '无法读取资料，请确认扩展安装完整，并允许此站点使用本地存储。';
            } finally { open.disabled = false; }
        });
        const notice = el('small');
        notice.setAttribute('role', 'status');
        open.id = 'hogwarts-night-editor';
        open.style.width = 'fit-content';
        host.append(open, notice);
    }
    if (typeof document === 'undefined') return;
    mount();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
    const ctx = api?.getContext?.();
    const ready = (ctx?.eventTypes ?? ctx?.event_types)?.APP_READY;
    if (ready && !document.getElementById('hogwarts-night-editor')) ctx?.eventSource?.once?.(ready, mount);
}

function showEditor(rows) {
    let edits = readEdits(), current, page = 0;
    const size = 40;
    const dialog = el('dialog');
    dialog.id = 'hogwarts-night-data';
    dialog.setAttribute('aria-label', '霍格沃茨夜话 · 编辑资料');
    const style = el('style', `
        #hogwarts-night-data{width:min(900px,96vw);max-height:94dvh;margin:auto;overflow:auto;padding:16px;border-radius:12px;
            color:var(--SmartThemeBodyColor,#eee);background:var(--SmartThemeBlurTintColor,#25252c);backdrop-filter:blur(24px);
            border:1px solid var(--SmartThemeBorderColor,#777);text-align:left;box-sizing:border-box}
        #hogwarts-night-data::backdrop{background:#0009}
        #hogwarts-night-data .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-block:7px}
        #hogwarts-night-data .grow{flex:1 1 140px;min-width:0;overflow-wrap:anywhere}
        #hogwarts-night-data button{width:auto;margin:0;white-space:normal;cursor:pointer;font-size:inherit}
        #hogwarts-night-data button:disabled{opacity:.45;cursor:default}
        #hogwarts-night-data select{width:auto;margin:0}
        #hogwarts-night-data main{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:14px}
        #hogwarts-night-data .matches{height:min(40dvh,340px);overflow:auto;border:1px solid #8886;border-radius:6px}
        #hogwarts-night-data .matches button{display:block;color:inherit;background:none;text-align:left;border:0;
            padding:8px;width:100%;border-radius:0;overflow-wrap:anywhere}
        #hogwarts-night-data .matches button:hover{background:#9992}
        #hogwarts-night-data button[aria-current=true]{background:#79acd43b;box-shadow:inset 3px 0 #79acd4}
        #hogwarts-night-data textarea{width:100%;height:min(29dvh,245px);min-height:96px;font:inherit;line-height:1.65;
            resize:vertical;box-sizing:border-box}
        #hogwarts-night-data details{white-space:pre-wrap;overflow-wrap:anywhere}
        #hogwarts-night-data summary{cursor:pointer}
        @media (max-width:650px){
            #hogwarts-night-data main{grid-template-columns:1fr;gap:4px}
            #hogwarts-night-data .matches{height:18dvh}
            #hogwarts-night-data textarea{height:20dvh}
        }`);
    const tools = el('div', '', 'bar'), file = el('input');
    file.type = 'file';
    file.accept = 'application/json,.json';
    file.hidden = true;
    const download = button('导出修改', exportFile);
    const clear = button('恢复全部', () => {
        if (confirm('清除本站所有霍格沃茨夜话资料修改和未保存的内容？')) persist({}, '已恢复全部默认资料。');
    });
    const close = button('关闭', () => { if (mayLeave()) dialog.close(); });
    tools.append(el('strong', '霍格沃茨夜话 · 编辑资料', 'grow'), button('导入修改', () => file.click()), file, download, clear, close);
    const hint = el('small', '仅保存在当前浏览器和站点，保存后下次生成生效。换设备时可导出再导入。');
    const filters = el('div', '', 'bar'), category = el('select'), search = el('input', '', 'text_pole grow');
    category.setAttribute('aria-label', '资料类别');
    for (const [value, label] of Object.entries({ all: '全部资料', ...kinds, edited: '已修改' })) {
        category.add(new Option(label, value));
    }
    search.type = 'search';
    search.autofocus = true;
    search.placeholder = '搜索名称、别称或正文，可用空格分词';
    search.setAttribute('aria-label', search.placeholder);
    filters.append(category, search);
    const main = el('main'), left = el('div'), right = el('div');
    const matches = el('div', '', 'matches'), paging = el('div', '', 'bar'), count = el('small', '', 'grow');
    const prev = button('上一页', () => { page--; render(true); });
    const next = button('下一页', () => { page++; render(true); });
    paging.append(count, prev, next);
    left.append(matches, paging);
    const title = el('strong', '', 'grow'), heading = el('div', '', 'bar'), length = el('small');
    heading.append(title, length);
    const body = el('textarea', '', 'text_pole');
    body.setAttribute('aria-label', '条目正文');
    const actions = el('div', '', 'bar'), save = button('保存修改', saveEntry), reset = button('恢复此条', resetEntry);
    const status = el('small', '', 'grow');
    status.setAttribute('role', 'status');
    actions.append(save, reset, status);
    const original = el('details'), source = el('div');
    original.append(el('summary', '查看默认正文'), source);
    right.append(heading, body, actions, original);
    main.append(left, right);
    dialog.append(style, tools, hint, filters, main);

    const text = row => edits[row.key] ?? row.base;
    const dirty = () => current && body.value !== text(current);
    const mayLeave = () => !dirty() || confirm('放弃这条尚未保存的修改？');
    function controls() {
        length.textContent = current ? body.value.length + ' 字' : '';
        save.disabled = !dirty();
        reset.disabled = !dirty() && !edits[current?.key];
    }
    function select(row) {
        current = row;
        title.textContent = row ? '【' + kinds[row.kind] + '】' + row.label : '没有匹配的条目';
        body.disabled = !row;
        body.value = row ? text(row) : '';
        source.textContent = row?.base || '（默认留空）';
        original.hidden = !row;
        original.open = false;
        status.textContent = '';
        for (const b of matches.children) b.setAttribute('aria-current', String(b.dataset.key === row?.key));
        controls();
    }
    function render(reselect) {
        const words = search.value.trim().split(/\s+/).map(normalize).filter(Boolean);
        const hits = [[], [], []], kind = category.value;
        for (const row of rows.values()) {
            if (kind === 'edited' ? !edits[row.key] : kind !== 'all' && row.kind !== kind) continue;
            let rank = 0;
            for (const word of words) {
                if (row.terms.includes(word)) continue;
                if (row.terms.some(term => term.includes(word))) rank = Math.max(1, rank);
                else if (normalize(text(row)).includes(word)) rank = 2;
                else { rank = -1; break; }
            }
            if (rank >= 0) hits[rank].push(row);
        }
        const results = hits.flat();
        const pages = Math.max(1, Math.ceil(results.length / size));
        page = Math.max(0, Math.min(page, pages - 1));
        const visible = results.slice(page * size, (page + 1) * size);
        count.textContent = results.length + ' 条 · ' + (page + 1) + '/' + pages + ' 页';
        prev.disabled = !page;
        next.disabled = page >= pages - 1;
        const scroll = matches.scrollTop;
        matches.replaceChildren(...visible.map(row => {
            const b = button((edits[row.key] ? '● ' : '') + kinds[row.kind] + ' · ' + row.label, () => {
                if (current !== row && mayLeave()) select(row);
            });
            b.dataset.key = row.key;
            b.setAttribute('aria-current', String(row === current));
            return b;
        }));
        matches.scrollTop = reselect ? 0 : scroll;
        if (reselect && !dirty()) select(visible[0]);
        download.disabled = clear.disabled = !Object.keys(edits).length;
    }
    function persist(updated, message) {
        try {
            if (Object.keys(updated).length) localStorage.setItem(storageKey, JSON.stringify(updated));
            else localStorage.removeItem(storageKey);
        } catch {
            status.textContent = '保存失败，请检查站点存储权限和剩余空间。';
            return;
        }
        edits = updated;
        render(false);
        select(current);
        status.textContent = message;
    }
    function saveEntry() {
        const value = cleanText(body.value);
        if (!value) {
            status.textContent = '请输入非空纯文本，不能包含英文花括号或空字符。';
            return;
        }
        const updated = { ...edits };
        if (value === current.base) delete updated[current.key];
        else updated[current.key] = value;
        persist(updated, '已保存。');
    }
    function resetEntry() {
        if (!confirm('用默认正文替换当前条目？')) return;
        const updated = { ...edits };
        delete updated[current.key];
        persist(updated, '已恢复默认正文。');
    }
    function exportFile() {
        const blob = new Blob([JSON.stringify(edits, null, 2)], { type: 'application/json' });
        const link = el('a');
        link.href = URL.createObjectURL(blob);
        link.download = '霍格沃茨夜话-本地修改.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
    file.onchange = async () => {
        const selected = file.files[0];
        file.value = '';
        if (!selected) return;
        try {
            if (selected.size > 8 * 1024 * 1024) throw Error();
            const data = JSON.parse((await selected.text()).replace(/^\uFEFF/, ''));
            if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error();
            const updated = { ...edits };
            let accepted = 0, skipped = 0;
            for (const [key, raw] of Object.entries(data)) {
                const row = rows.get(key), value = cleanText(raw);
                if (!row || !value) { skipped++; continue; }
                if (value === row.base) delete updated[key];
                else updated[key] = value;
                accepted++;
            }
            if (!accepted) {
                status.textContent = '没有可导入的修改，请检查条目名称、正文及英文花括号。';
                return;
            }
            const summary = '导入 ' + accepted + ' 条，跳过 ' + skipped + ' 条。';
            if (dialog.open && mayLeave() && confirm(summary + '覆盖同名条目并保留其余修改？')) persist(updated, summary);
        } catch {
            status.textContent = '请导入本编辑器导出的 JSON 文件，大小不超过 8 MB。';
        }
    };
    body.oninput = () => { status.textContent = dirty() ? '尚未保存' : ''; controls(); };
    search.oninput = category.onchange = () => { page = 0; render(true); };
    dialog.oncancel = event => { if (!mayLeave()) event.preventDefault(); };
    dialog.onclose = () => dialog.remove();
    render(true);
    document.body.append(dialog);
    dialog.showModal();
}
