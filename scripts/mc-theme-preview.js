// Local preview of the MisterCucina sections (approximation of Shopify Liquid with LiquidJS).
// Renders the mc-* sections of header-group, index and footer-group with the demo content into
// <out>/index.html (Horizon's own header is shown as a placeholder). Not a substitute for
// `shopify theme dev`, only a quick visual check against the Figma file.
//
//   npm i --no-save liquidjs && node scripts/mc-theme-preview.js /tmp/mc-preview
const { Liquid, Tag } = require('liquidjs');
const fs = require('fs');
const path = require('path');

const THEME = path.resolve(__dirname, '../horizon');
const OUT = path.resolve(process.argv[2] || '.');
fs.mkdirSync(OUT, { recursive: true });

const engine = new Liquid({
  root: [path.join(THEME, 'snippets')],
  extname: '.liquid',
  strictFilters: true,
  jsTruthy: false,
  dynamicPartials: true,
});

// Tags we do not need to emulate
for (const name of ['schema', 'stylesheet', 'javascript', 'doc']) {
  engine.registerTag(name, class extends Tag {
    constructor(token, remain, liquid) {
      super(token, remain, liquid);
      this.tpls = [];
      const stream = liquid.parser.parseStream(remain);
      stream.on(`tag:end${name}`, () => stream.stop()).on('template', (t) => this.tpls.push(t)).on('end', () => { throw new Error(`tag ${name} not closed`); });
      stream.start();
    }
    *render() { return ''; }
  });
}
engine.registerTag('style', class extends Tag {
  constructor(token, remain, liquid) {
    super(token, remain, liquid);
    this.tpls = [];
    const stream = liquid.parser.parseStream(remain);
    stream.on('tag:endstyle', () => stream.stop()).on('template', (t) => this.tpls.push(t)).on('end', () => { throw new Error('style not closed'); });
    stream.start();
  }
  *render(ctx, emitter) {
    emitter.write('<style>');
    yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter);
    emitter.write('</style>');
  }
});
engine.registerTag('form', class extends Tag {
  constructor(token, remain, liquid) {
    super(token, remain, liquid);
    this.tpls = [];
    const stream = liquid.parser.parseStream(remain);
    stream.on('tag:endform', () => stream.stop()).on('template', (t) => this.tpls.push(t)).on('end', () => { throw new Error('form not closed'); });
    stream.start();
    const m = token.args.match(/class:\s*'([^']+)'/);
    this.cls = m ? m[1] : '';
  }
  *render(ctx, emitter) {
    ctx.push({ form: { errors: null, posted_successfully: false } });
    emitter.write(`<form class="${this.cls}">`);
    yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter);
    emitter.write('</form>');
    ctx.pop();
  }
});

const money = (cents) => {
  const n = Number(cents || 0) / 100;
  const [i, d] = n.toFixed(2).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d + ' €';
};
engine.registerFilter('money', money);
engine.registerFilter('asset_url', (v) => `file://${THEME}/assets/${v}`);
engine.registerFilter('handleize', (v) => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
engine.registerFilter('url_for_vendor', (v) => `/collections/vendors?q=${encodeURIComponent(v)}`);
engine.registerFilter('placeholder_svg_tag', (v, cls) => `<svg class="${cls || ''}" viewBox="0 0 10 10"><rect width="10" height="10" fill="#ddd"/></svg>`);
engine.registerFilter('payment_type_svg_tag', (v) => `<svg width="38" height="24"><rect width="38" height="24" rx="3" fill="#e4e4e8"/><text x="4" y="16" font-size="9">${v}</text></svg>`);
engine.registerFilter('t', (v) => ({ 'content.search_input_label': 'Cerca', 'content.search': 'Cerca' }[v] || v));
engine.registerFilter('image_url', (v) => v);
engine.registerFilter('image_tag', (v) => `<img src="${v}">`);
engine.registerFilter('inline_asset_content', (v) => '');
engine.registerFilter('remove_last', (v, s) => { const i = String(v).lastIndexOf(s); return i < 0 ? v : String(v).slice(0, i) + String(v).slice(i + s.length); });

const settingsSchema = JSON.parse(fs.readFileSync(path.join(THEME, 'config/settings_schema.json'), 'utf8'));
const settings = {};
for (const g of settingsSchema) for (const s of g.settings || []) if (s.id && 'default' in s) settings[s.id] = s.default;
Object.assign(settings, JSON.parse(fs.readFileSync(path.join(THEME, 'config/settings_data.json'), 'utf8')).current);
settings.type_body_font = { fallback_families: 'sans-serif' };

const globals = {
  settings,
  routes: { root_url: '/', all_products_collection_url: '/collections/all', search_url: '/search', cart_add_url: '/cart/add' },
  linklists: { 'main-menu': { links: ['Cottura', 'Cappe', 'Freddo', 'Lavaggio'].map((t) => ({ title: t, url: '#' })) } },
  localization: { available_countries: [{}], country: { name: 'Italia', iso_code: 'IT', currency: { iso_code: 'EUR', symbol: '€' } } },
  shop: { name: 'MisterCucina', enabled_payment_types: ['visa', 'master', 'american_express', 'paypal', 'diners_club', 'discover'] },
  request: { design_mode: true },
};

engine.options.globals = globals;

function loadJson(p) {
  let raw = fs.readFileSync(path.join(THEME, p), 'utf8');
  if (raw.trimStart().startsWith('/*')) raw = raw.slice(raw.indexOf('*/') + 2);
  return JSON.parse(raw);
}

async function renderGroup(file) {
  const d = loadJson(file);
  let html = '';
  for (const id of d.order) {
    const sec = d.sections[id];
    if (!sec.type.startsWith('mc-')) {
      html += `<div style="background:#1b2140;color:#fff;padding:24px;text-align:center;font:14px sans-serif">[Horizon section: ${sec.type}]</div>`;
      continue;
    }
    const src = fs.readFileSync(path.join(THEME, 'sections', sec.type + '.liquid'), 'utf8');
    const schema = JSON.parse(src.match(/{%\s*schema\s*%}([\s\S]*?){%\s*endschema\s*%}/)[1]);
    const settingsFull = {};
    for (const s of schema.settings || []) if (s.id) settingsFull[s.id] = s.default ?? null;
    Object.assign(settingsFull, sec.settings);
    const blocks = (sec.block_order || []).map((bid) => {
      const b = sec.blocks[bid];
      const bs = (schema.blocks || []).find((x) => x.type === b.type) || { settings: [] };
      const st = {};
      for (const s of bs.settings || []) if (s.id) st[s.id] = s.default ?? null;
      Object.assign(st, b.settings);
      return { id: bid, type: b.type, settings: st, shopify_attributes: '' };
    });
    const tpl = engine.parse(src);
    const out = await engine.render(tpl, { ...globals, section: { id, settings: settingsFull, blocks } });
    const cls = schema.class || '';
    html += `<${schema.tag || 'section'} class="shopify-section ${cls}" id="shopify-section-${id}">${out}</${schema.tag || 'section'}>`;
  }
  return html;
}

(async () => {
  const brand = await engine.renderFile('mc-brand-styles', globals);
  const head = await renderGroup('sections/header-group.json');
  const main = await renderGroup('templates/index.json');
  const foot = await renderGroup('sections/footer-group.json');
  const css = `file://${THEME}/assets/mistercucina.css`;
  const html = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>*,*::before,*::after{box-sizing:border-box} body{margin:0;font-family:var(--font-body--family)} img{max-width:100%;display:block} .visually-hidden{position:absolute;clip:rect(0 0 0 0);width:1px;height:1px;overflow:hidden} .button-unstyled{background:none;border:0;font:inherit;padding:0}</style>
  ${brand}<link rel="stylesheet" href="${css}"></head><body>${head}<main>${main}</main><footer>${foot}</footer>
  <script>window.Shopify={designMode:false};</script></body></html>`;
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  console.log('ok', html.length);
})().catch((e) => { console.error(e); process.exit(1); });
