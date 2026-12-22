#!/usr/bin/env node
// Builds Sixfathom's demo fixture from REAL engine output (contract C-16).
//
// It creates a throwaway database on the engine's LOCAL stack (Postgres
// template + PostgREST + Supabase Auth, all on this computer), configures the
// fictional restaurant through the engine's own owner API — exactly what an
// owner would do in the dashboard — and snapshots what the database returns:
// the admin menu, settings and configuration. It also records real quotes for
// varied carts (src/demo/parity.json) so the demo engine can be checked
// against the database (tests/demo-parity.test.mjs).
//
// Needs the engine's private workspace (the sibling restaurant-engine repo,
// with `npm run db:start` running):
//   RTE_WORKSPACE=../../../restaurant-engine npm run snapshot-fixture
// Local only; it never contacts a hosted service. Fictional business,
// reserved example domains, 555-01xx phone numbers.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const workspace = path.resolve(process.env.RTE_WORKSPACE || path.join(site, '..', '..', '..', 'restaurant-engine'));
if (!fs.existsSync(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'))) {
  console.error(`The engine workspace was not found at ${workspace}. Set RTE_WORKSPACE.`);
  process.exit(1);
}
// An isolated database, state file and ports: never the engine's own preview.
const DB = 'rte_sixfathom_fixture';
process.env.RTE_HARNESS_DB = DB;
process.env.RTE_HARNESS_STATE = path.join(os.tmpdir(), 'rte-sixfathom-fixture.json');
process.env.RTE_HARNESS_GATEWAY_PORT = '55091';
process.env.RTE_HARNESS_POSTGREST_PORT = '55092';
process.env.RTE_HARNESS_AUTH_PORT = '55093';
const { prepareDatabase, startStack } = await import(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'));
const H = await import(path.join(workspace, 'apps', 'admin-harness', 'scripts', 'harness.mjs'));

const OWNER = { email: 'owner@sixfathom.example', password: 'sixfathom-owner-local-only' };
const PHOTOS = JSON.parse(fs.readFileSync(path.join(site, 'src', 'demo', 'photos.json'), 'utf8'));

await prepareDatabase(DB, { fresh: true, auth: true });
const stack = await startStack({ database: DB, auth: true, siteUrl: 'http://127.0.0.1:5830', gatewayPort: 55091, postgrestPort: 55092, authPort: 55093 });
try {
  const service = H.serviceClient();
  const created = await service.auth.admin.createUser({ email: OWNER.email, password: OWNER.password, email_confirm: true });
  if (created.error) throw new Error(created.error.message);
  await H.superuser((db) => db.query("select restaurant.grant_role($1, 'owner')", [OWNER.email]));
  const owner = await H.signedIn(OWNER);
  const call = (fn, args) => H.call(owner, fn, args);

  // ---- The business -------------------------------------------------------
  await call('restaurant_admin_update_settings', {
    p_patch: {
      businessName: 'Sixfathom', phone: '+12075550163', email: 'hello@sixfathom.example',
      addressLine1: '44 Tallow Wharf', locality: 'Portland', region: 'ME', postcode: '04101', countryCode: 'US',
      currency: 'USD', locale: 'en-US', timeZone: 'America/New_York',
      pickupEnabled: true, pickupPrepMinutes: 25, deliveryEnabled: true, deliveryPrepMinutes: 50,
      acceptanceMode: 'manual', acceptanceExpiryMinutes: 10, laterTodayEnabled: true, scheduledDaysAhead: 4, slotMinutes: 15,
      // An illustrative rate for prepared food (the owner sets the real one).
      taxMode: 'exclusive', taxRatePpm: 80000, taxLabel: 'Sales tax', taxDeliveryFee: false,
    },
  });
  const P = (weekday, opens, closes) => ({ weekday, opens, closes });
  // Lunch straight through to supper; closed on Tuesdays, an hour later on Friday and Saturday.
  await call('restaurant_admin_save_hours', {
    p_kind: 'opening',
    p_hours: [P(1, '11:30', '20:30'), P(3, '11:30', '20:30'), P(4, '11:30', '20:30'), P(5, '11:30', '21:30'), P(6, '11:30', '21:30'), P(7, '11:30', '20:00')],
  });
  // Online ordering around the clock, so the DEMO takes orders whenever someone
  // tries it (a demo convenience: a real restaurant sets its own ordering hours).
  await call('restaurant_admin_save_hours', { p_kind: 'ordering', p_hours: [1, 2, 3, 4, 5, 6, 7].map((d) => P(d, '00:00', '00:00')) });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Old Port & East End', fee: 399, minimum: 2500, freeOver: 9000, active: true } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'West End & Libbytown', fee: 499, minimum: 3000, active: true, postcodes: [{ postcode: '04102' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'South Portland', fee: 699, minimum: 4000, active: true, postcodes: [{ postcode: '04106' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Falmouth', fee: 999, minimum: 6000, active: false, postcodes: [{ postcode: '04105' }] } });
  await call('restaurant_admin_save_payment_methods', { p_methods: [{ code: 'cash', enabled: true, pickup: true, delivery: true }, { code: 'card_in_person', enabled: true, pickup: true, delivery: true }] });

  // ---- Option groups --------------------------------------------------------
  // What an option brings into a dish. Every dish that offers it says "may contain",
  // so a choice never adds an allergen the page did not mention.
  const BRINGS = {
    'Brown butter & capers': ['milk'],
    'Chilled half lobster': ['crustaceans'],
    'Cocktail sauce': ['fish', 'mustard', 'sulphites'],
    'Cold, with a little mayo': ['eggs', 'mustard'],
    'Coleslaw': ['eggs', 'mustard'],
    'Corn on the cob': ['milk'],
    'Cup of clam chowder': ['milk', 'celery', 'molluscs'],
    'Double coleslaw': ['eggs', 'mustard'],
    'Double fries': ['gluten', 'crustaceans', 'eggs', 'fish', 'milk', 'molluscs'],
    'Drawn butter': ['milk'],
    'Extra drawn butter': ['milk'],
    'Fries': ['gluten', 'crustaceans', 'eggs', 'fish', 'milk', 'molluscs'],
    'Fries & coleslaw': ['gluten', 'crustaceans', 'eggs', 'fish', 'milk', 'mustard', 'molluscs'],
    'Garlic & parsley butter': ['milk'],
    'Lemon aioli': ['eggs'],
    'Malt vinegar': ['gluten'],
    'Mignonette': ['sulphites'],
    'New potatoes': ['milk'],
    'Oyster crackers': ['gluten'],
    'Six more shrimp': ['crustaceans'],
    'Skillet cornbread': ['gluten', 'eggs', 'milk'],
    'Tartar sauce': ['eggs', 'mustard'],
    'Toasted split-top': ['gluten', 'milk'],
    'Warm, in drawn butter': ['milk'],
    'With vanilla ice cream': ['eggs', 'milk'],
  };
  const broughtBy = new Map();
  const group = async (g) => {
    const { id } = await call('restaurant_admin_save_modifier_group', { p_group: g });
    broughtBy.set(id, g.options.flatMap((x) => BRINGS[x.name] ?? []));
    return id;
  };
  const withOptions = (i) => {
    if (!i.allergens) return i;
    const stated = new Set(i.allergens.map((x) => x.code));
    const added = [...new Set((i.groupIds ?? []).flatMap((id) => broughtBy.get(id) ?? []))].filter((code) => !stated.has(code));
    // A dish is not called gluten-free or dairy-free when one of its own options is not.
    const off = [added.includes('gluten') && 'gluten_free', added.includes('milk') && 'dairy_free'];
    return {
      ...i,
      allergens: [...i.allergens, ...added.map((code) => ({ code, level: 'may_contain' }))],
      ...(i.dietaryTags ? { dietaryTags: i.dietaryTags.filter((tag) => !off.includes(tag)) } : {}),
    };
  };
  const o = (name, priceDelta = 0, isDefault = false) => ({ name, priceDelta, isDefault });
  const shucked = await group({ name: 'Opened or closed', min: 1, max: 1, options: [o('Opened, on ice', 0, true), o('In the shell, to open at home')] });
  const rawSauce = await group({ name: 'With', description: 'Lemon comes with everything. Up to three.', min: 0, max: 3, options: [o('Mignonette'), o('Cocktail sauce'), o('Fresh horseradish'), o('Hot sauce')] });
  const cold = await group({ name: 'Add to the platter', min: 0, max: 2, options: [o('Chilled half lobster', 1900), o('Six more shrimp', 1500)] });
  const crackers = await group({ name: 'Alongside', min: 0, max: 2, options: [o('Oyster crackers'), o('Skillet cornbread', 450), o('Extra drawn butter', 150)] });
  const warmCold = await group({ name: 'Warm or cold', min: 1, max: 1, options: [o('Warm, in drawn butter'), o('Cold, with a little mayo')] });
  const bun = await group({ name: 'Bun', min: 1, max: 1, options: [o('Toasted split-top', 0, true), o('Gluten-free bun', 200), o('No bun, on lettuce')] });
  const rollSide = await group({ name: 'Comes with', min: 1, max: 1, options: [o('Kettle chips & a pickle', 0, true), o('Fries', 300), o('Coleslaw', 200), o('Cup of clam chowder', 700)] });
  const frySide = await group({ name: 'Sides in the basket', min: 1, max: 1, options: [o('Fries & coleslaw', 0, true), o('Double fries'), o('Double coleslaw')] });
  const drySauce = await group({ name: 'Sauces', description: 'Up to two.', min: 0, max: 2, options: [o('Tartar sauce', 0, true), o('Cocktail sauce'), o('Malt vinegar'), o('Lemon aioli')] });
  const crack = await group({ name: 'The shell', min: 1, max: 1, options: [o('Whole, with a cracker and a bib', 0, true), o('Cracked for me')] });
  const butter = await group({ name: 'Butter', min: 1, max: 1, options: [o('Drawn butter', 0, true), o('Garlic & parsley butter'), o('No butter, lemon only')] });
  const finish = await group({ name: 'Finished with', min: 1, max: 1, options: [o('Brown butter & capers', 0, true), o('Olive oil & lemon'), o('Green herb sauce')] });
  const deepSide = await group({ name: 'Two sides', description: 'Two different sides, included.', min: 2, max: 2, options: [o('Corn on the cob'), o('New potatoes'), o('Coleslaw'), o('Fries'), o('Skillet cornbread', 100)] });
  const pie = await group({ name: 'How you like it', min: 0, max: 2, options: [o('Warmed'), o('With vanilla ice cream', 300)] });
  const ice = await group({ name: 'Ice', min: 1, max: 1, options: [o('Regular ice', 0, true), o('Light ice'), o('No ice')] });

  // ---- Menu -------------------------------------------------------------------
  // In the order of the water: the tide line first. The website gives each category its depth
  // (src/content/schema.ts, "Depths") and takes the order from here.
  const cat = async (c) => (await call('restaurant_admin_save_category', { p_category: c })).id;
  const raw = await cat({ name: 'Raw bar', description: 'Opened when you order, packed on ice with lemon.' });
  const chowder = await cat({ name: 'Chowder', description: 'Made each morning. Quarts leave cold, to warm at home.' });
  const rolls = await cat({ name: 'Rolls', description: 'On a split-top bun, toasted in butter on both sides.' });
  const fryer = await cat({ name: 'Fryer', description: 'Dipped in buttermilk, rolled in cracker crumb, fried when you order.' });
  const deep = await cat({ name: 'Deep water', description: 'Off the grill or out of the steamer, with two sides.' });
  const sides = await cat({ name: 'Sides' });
  const sweet = await cat({ name: 'Pie' });
  const drinks = await cat({ name: 'Drinks' });

  const A = (codes, may = []) => ({ allergenInfo: 'provided', allergens: [...codes.map((code) => ({ code, level: 'contains' })), ...may.map((code) => ({ code, level: 'may_contain' }))] });
  const v = (name, price) => ({ name, price });
  const ids = {};
  const item = async (i) => { ids[i.name] = (await call('restaurant_admin_save_item', { p_item: { allowInstructions: true, ...withOptions(i) } })).id; return ids[i.name]; };
  // The fryer is shared and every sauce is a choice, so those allergens are declared as "may contain".
  await item({ categoryId: raw, name: 'Oysters', description: 'On the half shell: cold, briny, a little sweet. Served raw.*', variants: [v('Half dozen', 2100), v('Dozen', 3900)], groupIds: [shucked, rawSauce], ...A(['molluscs'], ['sulphites', 'mustard', 'fish']), dietaryTags: ['gluten_free'], maxQuantity: 6 });
  await item({ categoryId: raw, name: 'Littleneck clams', description: 'Small hard-shell clams, firm and salty. Served raw.*', variants: [v('Half dozen', 1300), v('Dozen', 2400)], groupIds: [shucked, rawSauce], ...A(['molluscs'], ['sulphites', 'mustard', 'fish']), dietaryTags: ['gluten_free'], maxQuantity: 6 });
  await item({ categoryId: raw, name: 'Shrimp cocktail', description: 'Poached in the shell with bay and lemon, then chilled. Cocktail sauce with real horseradish.', variants: [v('Six', 1600), v('Twelve', 2900)], ...A(['crustaceans'], ['sulphites', 'mustard', 'fish']), dietaryTags: ['gluten_free'], maxQuantity: 6 });
  await item({ categoryId: raw, name: 'The tide line', description: 'A dozen oysters, six littlenecks and six shrimp on ice, for two or three. The shellfish is raw.*', price: 7400, groupIds: [rawSauce, cold], ...A(['molluscs', 'crustaceans'], ['sulphites', 'mustard', 'fish']), dietaryTags: ['gluten_free'], maxQuantity: 4 });
  await item({ categoryId: chowder, name: 'Clam chowder', description: 'Clams, potatoes, salt pork and cream. Thick enough to notice, thin enough to be soup.', variants: [v('Cup', 800), v('Bowl', 1200), v('Quart', 2600)], groupIds: [crackers], ...A(['molluscs', 'milk', 'celery'], ['gluten', 'fish']), maxQuantity: 8 });
  await item({ categoryId: chowder, name: 'Lobster stew', description: 'Claw and knuckle in its own stock, cream and paprika butter.', variants: [v('Cup', 1400), v('Bowl', 2200)], groupIds: [crackers], ...A(['crustaceans', 'milk', 'celery'], ['gluten']), maxQuantity: 8 });
  await item({ categoryId: chowder, name: 'Steamers', description: 'Soft-shell clams with their broth for rinsing and butter for dipping.', variants: [v('One pound', 2200), v('Two pounds', 3900)], groupIds: [crackers], ...A(['molluscs', 'milk'], ['gluten']), maxQuantity: 6 });
  const served = [bun, rollSide];
  await item({ categoryId: rolls, name: 'Lobster roll', description: 'Claw, knuckle and tail, picked by hand. Nothing in it but lobster and what you choose below.', variants: [v('Quarter pound', 2900), v('Half pound', 4700)], groupIds: [warmCold, ...served], ...A(['crustaceans', 'gluten', 'milk'], ['eggs', 'molluscs', 'celery']), maxQuantity: 8 });
  await item({ categoryId: rolls, name: 'Crab roll', description: 'Sweet picked crab with lemon and chives.', price: 2600, groupIds: [warmCold, ...served], ...A(['crustaceans', 'gluten', 'milk'], ['eggs', 'molluscs', 'celery']), maxQuantity: 8 });
  await item({ categoryId: rolls, name: 'Shrimp roll', description: 'Chilled shrimp, celery, dill and a little mayo.', price: 2100, groupIds: served, ...A(['crustaceans', 'gluten', 'milk', 'eggs', 'celery'], ['molluscs']), maxQuantity: 8 });
  await item({ categoryId: rolls, name: 'Haddock sandwich', description: 'One big fried fillet, coleslaw, pickles and tartar sauce on a soft roll.', price: 1800, groupIds: [rollSide], ...A(['fish', 'gluten', 'milk', 'eggs', 'mustard'], ['crustaceans', 'molluscs', 'celery']), maxQuantity: 8 });
  const FRIED = ['gluten', 'milk', 'eggs', 'mustard'];
  await item({ categoryId: fryer, name: 'Haddock & chips', description: 'Thick white fillets, cut to order.', variants: [v('Two pieces', 2100), v('Three pieces', 2700)], groupIds: [frySide, drySauce], ...A(['fish', ...FRIED], ['crustaceans', 'molluscs']), maxQuantity: 8 });
  await item({ categoryId: fryer, name: 'Whole-belly clams', description: 'The whole clam, belly and all. Crisp outside, soft in the middle.', variants: [v('Half pint', 2400), v('Pint', 3900)], groupIds: [frySide, drySauce], ...A(['molluscs', ...FRIED], ['crustaceans', 'fish']), maxQuantity: 8 });
  await item({ categoryId: fryer, name: 'Sea scallops', description: 'Big dry scallops, fried just until they set.', price: 2900, groupIds: [frySide, drySauce], ...A(['molluscs', ...FRIED], ['crustaceans', 'fish']), maxQuantity: 8 });
  await item({ categoryId: fryer, name: 'Fisherman’s platter', description: 'Haddock, clams, scallops and shrimp in one basket. It feeds two, or one after a long day.', price: 4400, groupIds: [frySide, drySauce], ...A(['fish', 'molluscs', 'crustaceans', ...FRIED]), maxQuantity: 6 });
  await item({ categoryId: deep, name: 'Whole lobster', description: 'Steamed in seawater, by the pound.', variants: [v('1¼ lb', 3600), v('1½ lb', 4300), v('2 lb', 5900)], groupIds: [crack, butter, deepSide], ...A(['crustaceans'], ['milk', 'eggs', 'mustard', 'gluten', 'fish', 'molluscs']), maxQuantity: 8 });
  await item({ categoryId: deep, name: 'Grilled halibut', description: 'A thick center cut, grilled on the skin.', price: 3800, groupIds: [finish, deepSide], ...A(['fish'], ['milk', 'eggs', 'mustard', 'gluten', 'crustaceans', 'molluscs', 'sulphites']), maxQuantity: 8 });
  await item({ categoryId: deep, name: 'Grilled swordfish', description: 'An inch and a half thick, seared hard over the coals.', price: 3400, groupIds: [finish, deepSide], ...A(['fish'], ['milk', 'eggs', 'mustard', 'gluten', 'crustaceans', 'molluscs', 'sulphites']), maxQuantity: 8 });
  await item({ categoryId: sides, name: 'Corn on the cob', description: 'Two ears, butter and salt.', price: 600, ...A(['milk']), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: sides, name: 'Fries', description: 'Skin on, sea salt. From the same fryer as the fish.', variants: [v('Regular', 500), v('Large', 800)], ...A([], ['fish', 'molluscs', 'crustaceans', 'gluten', 'milk', 'eggs']) });
  await item({ categoryId: sides, name: 'Coleslaw', description: 'Cabbage, carrot, cider vinegar and a little mayo.', price: 450, ...A(['eggs', 'mustard']), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: sides, name: 'New potatoes', description: 'Boiled in salted water, with butter and dill.', price: 600, ...A(['milk']), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: sides, name: 'Skillet cornbread', description: 'One warm wedge with honey butter.', price: 550, ...A(['gluten', 'milk', 'eggs']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: sweet, name: 'Blueberry pie', description: 'Small wild blueberries, a butter crust, not much sugar.', variants: [v('Slice', 850), v('Whole pie', 3900)], groupIds: [pie], ...A(['gluten', 'milk', 'eggs']), dietaryTags: ['vegetarian'], maxQuantity: 6 });
  await item({ categoryId: sweet, name: 'Whoopie pie', description: 'Two soft chocolate cakes with marshmallow cream between them.', price: 550, ...A(['gluten', 'milk', 'eggs']), dietaryTags: ['vegetarian'], maxQuantity: 12 });
  await item({ categoryId: drinks, name: 'Blueberry lemonade', description: 'Lemons, wild blueberries, cane sugar.', price: 550, groupIds: [ice], ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 8 });
  await item({ categoryId: drinks, name: 'Iced tea', description: 'Black tea, unsweetened, with lemon.', price: 400, groupIds: [ice], ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 8 });
  await item({ categoryId: drinks, name: 'Root beer', description: 'In the bottle.', price: 450, ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 8 });
  await item({ categoryId: drinks, name: 'Sparkling water', price: 350, ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 8 });

  // Today: the whoopie pies are gone, and so are the whole blueberry pies (the engine marks them; the site only shows it).
  const adminMenu = await call('restaurant_admin_get_menu');
  const all = () => adminMenu.categories.flatMap((c) => c.items);
  const whole = all().find((i) => i.id === ids['Blueberry pie']).variants.find((x) => x.name === 'Whole pie');
  // Sold out "until I turn it back on", so the demo's examples never expire (a dated "available again"
  // time would quietly end them). Real restaurants choose their own; production behaviour is unchanged.
  await call('restaurant_admin_set_sold_out', { p_kind: 'variant', p_id: whole.id, p_until: 'indefinitely' });
  await call('restaurant_admin_set_sold_out', { p_kind: 'item', p_id: ids['Whoopie pie'], p_until: 'indefinitely' });
  // The engine opens online ordering only after one test order went through the kitchen.
  const tea = all().find((i) => i.id === ids['Root beer']);
  const tcart = { fulfillment: { method: 'pickup' }, lines: [{ itemId: tea.id, quantity: 1 }] };
  const tq = await call('restaurant_admin_quote_test_order', { p_cart: tcart });
  const tr = await call('restaurant_admin_place_test_order', {
    p_request: { idempotencyKey: crypto.randomBytes(32).toString('base64url'), cart: tcart, quoteFingerprint: tq.fingerprint, customer: { name: 'Test order', phone: '+12075550100', email: OWNER.email }, paymentMethod: 'cash' },
  });
  const tid = await H.idOf(owner, tr.code);
  for (const to of ['accepted', 'preparing', 'ready', 'completed']) await H.transition(owner, tid, to);
  await call('restaurant_admin_open_ordering');

  // ---- Snapshot -------------------------------------------------------------
  const menu = await call('restaurant_admin_get_menu');
  const settings = await call('restaurant_admin_get_settings');
  const configuration = await call('restaurant_admin_get_configuration');
  // Photos are the starter's own files (public/photos), listed by item name in src/demo/photos.json.
  const missingPhotos = [];
  for (const c of menu.categories) for (const i of c.items) {
    const file = PHOTOS.items[i.name];
    if (file) {
      if (!fs.existsSync(path.join(site, 'public', file))) missingPhotos.push(file);
      i.image = file;
    }
  }
  const pick = (x, keys) => Object.fromEntries(keys.map((k) => [k, x[k]]));
  const fixture = {
    format: 'restaurant-engine-demo-fixture@1',
    source: 'Snapshot of restaurant_admin_get_menu / _get_settings / _get_configuration from a local engine database configured by scripts/snapshot-fixture.mjs (fictional data).',
    menu: { ...menu, revision: 1 },
    settings: pick(settings, ['businessName', 'phone', 'email', 'addressLine1', 'addressLine2', 'locality', 'region', 'postcode', 'countryCode',
      'currency', 'locale', 'timeZone', 'taxMode', 'taxRatePpm', 'taxLabel', 'taxDeliveryFee', 'acceptanceMode', 'acceptanceExpiryMinutes',
      'emailRequired', 'pickupEnabled', 'pickupPrepMinutes', 'pickupMinimum', 'deliveryEnabled', 'deliveryPrepMinutes', 'laterTodayEnabled',
      'scheduledDaysAhead', 'slotMinutes', 'slotCapacity', 'maxLines', 'maxQuantityPerLine', 'maxItemsPerOrder', 'maxOpenOrdersPerPhone',
      'ordersPerHourCap', 'retentionDays', 'trackingAccessDays']),
    configuration: { hours: configuration.hours, closures: [], deliveryZones: configuration.deliveryZones, paymentMethods: configuration.paymentMethods },
  };

  // ---- Parity evidence: the public menu and real quotes for varied carts ----
  const visitor = H.client();
  const publicMenu = await H.call(visitor, 'restaurant_get_menu');
  const status = await H.call(visitor, 'restaurant_get_ordering_status');
  const orderable = publicMenu.categories.flatMap((c) => c.items).filter((i) => i.available && (i.variants.length ? i.variants.some((x) => x.available) : i.price !== null));
  let seed = 43;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const choice = (a) => a[Math.floor(rand() * a.length)];
  const zones = status.methods.delivery.zones ?? [];
  const carts = [];
  for (let n = 0; n < 60; n++) {
    const lines = [];
    for (let k = 0, count = 1 + Math.floor(rand() * 4); k < count; k++) {
      const it = choice(orderable);
      const line = { itemId: it.id, quantity: 1 + Math.floor(rand() * 3) };
      if (it.variants.length) line.variantId = choice(it.variants.filter((x) => x.available)).id;
      const options = [];
      for (const g of it.modifierGroups) {
        const avail = g.options.filter((x) => x.available);
        const want = Math.max(g.min, Math.floor(rand() * 3));
        for (const op of avail.slice(0, Math.min(want, g.max ?? want, avail.length))) options.push(op.id);
      }
      if (options.length) line.options = options;
      lines.push(line);
    }
    const zone = choice(zones);
    carts.push({ fulfillment: n % 3 === 0 && zone ? { method: 'delivery', zoneId: zone.id, ...(zone.postcodeRequired ? { postcode: zone.name === 'South Portland' ? '04106' : '04102' } : {}) } : { method: 'pickup' }, lines });
  }
  const sized = orderable.find((i) => i.variants.length);
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: sized.id, quantity: 1 }] }); // a missing size: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: ids['Whoopie pie'], quantity: 1 }] }); // sold out: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [] });
  const quotes = [];
  for (const cart of carts) {
    const { data } = await visitor.rpc('restaurant_quote', { p_cart: cart });
    quotes.push({ cart, answer: data });
  }

  fs.writeFileSync(path.join(site, 'src', 'demo', 'fixture.json'), `${JSON.stringify(fixture, null, 2)}\n`);
  fs.writeFileSync(path.join(site, 'src', 'demo', 'parity.json'), `${JSON.stringify({ publicMenu, quotes }, null, 2)}\n`);
  const items = menu.categories.reduce((n, c) => n + c.items.length, 0);
  console.log(`Wrote src/demo/fixture.json: ${menu.categories.length} categories, ${items} items, ${menu.modifierGroups.length} option groups, ${configuration.deliveryZones.length} delivery areas.`);
  console.log(`Wrote src/demo/parity.json: ${quotes.length} real quotes (${quotes.filter((q) => q.answer.ok).length} priced, ${quotes.filter((q) => !q.answer.ok).length} refused).`);
  if (missingPhotos.length) console.log(`Photos listed but not in public/: ${missingPhotos.join(', ')}`);
} finally {
  await stack.stop();
  await H.superuser(async () => {}).catch(() => {});
}
process.exit(0);
