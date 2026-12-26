// Everything that can stand in a room: width, depth, height in metres, and how it blocks light and bodies.
// form: solid | table (top on legs) | chair | bed | shelf | thin (hangs on a wall) | lamp | small (sits on something) | soft (no blocking)
const P = (w, d, h, form = 'solid', o = {}) => ({ w, d, h, form, ...o });
export const CATALOG = {
  sofa_a: P(1.81, 0.82, 0.71, 'chair', { seat: 0.42 }), sofa_b: P(2.2, 0.78, 0.9, 'chair', { seat: 0.42 }), sofa_c: P(1.57, 0.66, 0.8, 'chair', { seat: 0.42 }),
  armchair_a: P(0.82, 0.99, 1.02, 'chair', { seat: 0.45 }), armchair_b: P(0.9, 1.0, 1.05, 'chair', { seat: 0.45 }), armchair_c: P(0.75, 0.68, 0.95, 'chair', { seat: 0.45 }),
  coffee_a: P(1.2, 0.6, 0.39, 'table'), coffee_b: P(1.3, 0.82, 0.44, 'table'), ottoman: P(0.7, 0.5, 0.45),
  dining_chair: P(0.43, 0.58, 0.97, 'chair', { seat: 0.48 }), wood_chair: P(0.43, 0.54, 0.96, 'chair', { seat: 0.46 }), stool: P(0.4, 0.4, 0.44, 'table'),
  dining_table: P(1.9, 1.0, 0.76, 'table'), round_table: P(1.15, 1.15, 0.76, 'table'), desk: P(1.4, 0.7, 0.76, 'table'),
  nightstand_a: P(0.5, 0.4, 0.6), nightstand_b: P(0.45, 0.45, 0.56), side_table: P(0.5, 0.42, 0.5, 'table'),
  sideboard: P(2.0, 0.45, 0.62), drawers: P(1.14, 0.49, 1.88, 'shelf'), commode: P(1.1, 0.53, 1.05), cupboard: P(1.1, 0.55, 1.05), dresser: P(1.7, 0.56, 1.95),
  bookshelf: P(1.2, 0.42, 1.95, 'shelf'), shelf: P(0.95, 0.26, 2.0, 'shelf'), clock: P(0.55, 0.36, 2.0),
  bed_double: P(1.6, 2.1, 1.0, 'bed', { seat: 0.58 }), bed_single: P(1.0, 2.05, 0.9, 'bed', { seat: 0.55 }), daybed: P(1.97, 0.85, 1.0, 'bed', { seat: 0.45 }), wardrobe: P(1.3, 0.6, 2.05), wardrobe_s: P(0.9, 0.58, 2.0),
  tv: P(1.25, 0.24, 0.8, 'small'), tv_old: P(0.55, 0.42, 0.43, 'small'), boombox: P(0.6, 0.18, 0.4, 'small'), laptop: P(0.36, 0.3, 0.26, 'small'), console: P(0.3, 0.28, 0.09, 'small'),
  stove: P(0.6, 0.62, 0.9), counter: P(0.6, 0.62, 0.9), sink: P(1.0, 0.62, 0.9, 'solid', { top: 0.9 }), fridge: P(0.62, 0.65, 1.78), washer: P(0.6, 0.62, 0.86), wallunit: P(0.6, 0.34, 0.7, 'thin', { y: 1.42 }),
  microwave: P(0.52, 0.38, 0.28, 'small'), kettle: P(0.22, 0.17, 0.22, 'small'), pot: P(0.24, 0.24, 0.22, 'small'), board: P(0.4, 0.22, 0.04, 'small'), bottles: P(0.6, 0.08, 0.33, 'small'), cans: P(0.14, 0.05, 0.08, 'small'), bowl: P(0.28, 0.28, 0.08, 'small'), teaset: P(0.7, 0.37, 0.13, 'small'),
  toilet: P(0.38, 0.66, 0.8, 'solid', { seat: 0.42 }), basin: P(0.56, 0.45, 0.88), bath: P(1.68, 0.74, 0.56), radiator: P(1.0, 0.1, 0.6, 'thin', { y: 0.12 }),
  plant_a: P(0.45, 0.45, 1.15), plant_b: P(0.5, 0.5, 0.66, 'small'), plant_c: P(0.17, 0.18, 0.27, 'small'), vase: P(0.18, 0.18, 0.36, 'small'),
  lamp_table: P(0.32, 0.32, 0.5, 'small'), lamp_floor: P(0.42, 0.42, 1.6, 'lamp'), lamp_desk: P(0.2, 0.5, 0.6, 'small'), lamp_ceiling: P(0.36, 0.36, 0.7, 'thin'), lamp_flush: P(0.34, 0.34, 0.11, 'thin'),
  books: P(0.55, 0.16, 0.24, 'small'), alarm: P(0.12, 0.07, 0.16, 'small'), basket: P(0.38, 0.3, 0.12, 'small'), pillows: P(0.85, 0.5, 0.4, 'small'),
  shower: P(0.3, 0.16, 1.35, 'thin', { y: 0.85 }), rack: P(1.3, 0.8, 0.7, 'thin'), basket_l: P(0.42, 0.42, 0.5), shoes: P(0.8, 0.3, 0.72), car: P(1.86, 4.5, 1.46),
  tyres: P(0.68, 0.68, 0.95), tyres_s: P(0.68, 0.68, 0.57), drum: P(0.58, 0.58, 0.88), crate: P(0.8, 0.8, 0.8), barrier: P(1.25, 0.5, 1.32),
  counter_r: P(8, 0.5, 1.02), screen: P(0.06, 1.3, 2.05), trap: P(8, 1.9, 2.5), baffle: P(8, 0.09, 0.42), strip: P(1.3, 0.16, 0.07, 'thin'), marks_r: P(0.1, 0.1, 0.01, 'thin'), gunrack: P(2.2, 0.4, 1.95), bench_r: P(1.9, 0.5, 0.46),
  // Restaurants, diners and petrol stations (drawn in stock.js)
  booth: P(1.2, 0.6, 1.12, 'chair', { seat: 0.46 }), table_b: P(0.66, 1.16, 0.75, 'table'), table_r: P(0.74, 0.74, 0.75, 'table'), bar: P(1.0, 0.6, 1.08), barstool: P(0.38, 0.38, 0.76), backbar: P(1.2, 0.42, 0.95), bottlebar: P(1.2, 0.38, 2.1, 'shelf'), cigs: P(1.2, 0.36, 2.15), host: P(0.6, 0.45, 1.12), jukebox: P(0.86, 0.6, 1.5),
  range: P(0.9, 0.75, 0.92, 'solid', { top: 0.92 }), fryer: P(0.6, 0.75, 0.95), steel_t: P(1.4, 0.7, 0.9, 'table'), sink_k: P(1.4, 0.7, 0.9, 'solid', { top: 0.9 }), fridge_k: P(1.2, 0.72, 2.0), shelf_k: P(1.1, 0.46, 1.9, 'shelf'), hood: P(2.0, 0.85, 0.6, 'thin', { y: 1.95 }), crates: P(0.52, 0.38, 0.84), safe: P(0.5, 0.48, 0.72),
  gondola: P(1.0, 0.86, 1.4), cooler: P(0.76, 0.72, 2.06), icebox: P(1.3, 0.68, 0.9), atm: P(0.5, 0.48, 1.45), rack_w: P(0.8, 0.36, 1.45), workbench: P(1.8, 0.68, 0.92, 'table'), toolchest: P(0.72, 0.48, 1.05), neon: P(1.5, 0.05, 0.4, 'thin', { y: 2.16 }), menu: P(1.6, 0.05, 0.6, 'thin', { y: 2.16 }),
  till: P(0.42, 0.42, 0.34, 'small'), taps: P(0.5, 0.2, 0.42, 'small'), coffee: P(0.5, 0.44, 0.5, 'small'), cakes: P(0.6, 0.38, 0.36, 'small'), caddy: P(0.2, 0.14, 0.2, 'small'), plates: P(0.5, 0.3, 0.1, 'small'), cups: P(0.3, 0.2, 0.12, 'small'), pans: P(0.5, 0.36, 0.2, 'small'),
  divider: P(1.6, 0.32, 1.2), handbasin: P(0.36, 0.28, 0.9), setting: P(0.4, 0.4, 0.2, 'small'), exting: P(0.24, 0.16, 0.6, 'thin', { y: 0.95 }), coats: P(0.9, 0.16, 0.9, 'thin', { y: 0.95 }), notice: P(0.6, 0.04, 0.8, 'thin', { y: 1.15 }), advert: P(0.78, 0.04, 1.1, 'thin', { y: 1.05 }), files: P(0.46, 0.56, 1.32),
  pendant: P(0.38, 0.38, 0.78, 'thin'), panel: P(1.2, 0.3, 0.06, 'thin'),
  // MRT station, school, airport and mall (drawn in wares.js). low: glass from there up. boxes: what is really solid.
  psd: P(2.4, 0.14, 2.44, 'pane', { low: 0.14 }), psd_h: P(1.2, 0.14, 2.44, 'pane', { low: 0.14 }), psd_d: P(1.5, 0.1, 2.44, 'pane', { low: 0.1 }), car_w: P(2.4, 0.14, 2.36, 'pane', { low: 0.92 }), car_h: P(1.14, 0.14, 2.36, 'pane', { low: 0.92 }), car_d: P(1.5, 0.1, 2.36, 'pane', { low: 0.92 }), front_g: P(1.1, 0.07, 2.34, 'pane', { low: 0.12 }),
  car_in: P(3.9, 2.6, 2.4, 'thin'), car_e: P(2.6, 0.06, 2.36, 'thin'), tseat: P(2.1, 0.46, 0.46, 'solid', { seat: 0.44 }), tseat_h: P(0.98, 0.46, 0.46, 'solid', { seat: 0.44 }), pole_t: P(0.05, 0.05, 2.3, 'thin'), edge: P(1.5, 0.9, 0.01, 'thin'), door_n: P(1.1, 0.04, 0.3, 'thin'),
  faregate: P(0.3, 1.75, 1.02), stub: P(0.3, 0.1, 1.1, 'pane', { low: 0.1 }), tvm: P(0.95, 0.72, 1.95), pillar: P(0.6, 0.6, 3.6), bench_p: P(1.7, 0.5, 0.46, 'solid', { seat: 0.46 }), sysmap: P(1.9, 0.05, 1.3, 'thin', { y: 1.0 }), lightbox: P(1.25, 0.08, 1.75, 'thin', { y: 0.7 }), way_s: P(2.2, 0.14, 0.4, 'thin'), board_f: P(1.7, 0.12, 0.62, 'thin'), name_s: P(2.2, 0.05, 0.42, 'thin', { y: 2.3 }),
  joints: P(1, 1, 0.01, 'thin'), bin_p: P(0.84, 0.36, 0.95), console_d: P(1.8, 0.8, 1.12), cctv: P(1.8, 0.08, 0.95, 'thin', { y: 1.42 }), switchgear: P(0.8, 0.6, 2.1), lockers: P(1.2, 0.45, 1.85),
  desk_s: P(0.66, 0.5, 0.74, 'table'), chair_s: P(0.4, 0.46, 0.8, 'chair', { seat: 0.44 }), paper_s: P(0.42, 0.3, 0.02, 'small'), board_w: P(3.0, 0.08, 1.25, 'thin', { y: 0.92 }), poster: P(0.62, 0.02, 0.86, 'thin', { y: 1.2 }), lowshelf: P(1.4, 0.4, 0.86, 'shelf'), stall: P(0.04, 1.4, 1.98), mirror_p: P(0.5, 0.03, 0.8, 'thin'), libshelf: P(1.2, 0.36, 2.0, 'shelf'), trophy: P(1.6, 0.42, 1.95), pigeon: P(1.3, 0.34, 1.7, 'shelf'), clock_w: P(0.36, 0.05, 0.36, 'thin', { y: 2.3 }),
  court: P(8, 5.6, 0.01, 'thin'), hoop: P(1.5, 0.75, 1.3, 'thin', { y: 1.75 }), bars: P(1.0, 0.16, 2.5), bench_g: P(2.4, 0.28, 0.36, 'solid', { seat: 0.36 }), vault: P(1.5, 0.55, 1.15), mat_g: P(2.0, 1.2, 0.22), mats: P(1.5, 1.0, 0.92), balls: P(1.3, 0.5, 1.15),
  xray: P(2.5, 0.95, 1.4), arch_d: P(1.02, 0.5, 2.2, 'solid', { boxes: [[-0.51, 0, -0.25, -0.39, 2.2, 0.25], [0.39, 0, -0.25, 0.51, 2.2, 0.25], [-0.39, 2.02, -0.25, 0.39, 2.2, 0.25]] }), checkin: P(1.7, 0.75, 1.12), desk_n: P(1.1, 0.06, 0.4, 'thin', { y: 2.3 }), queue: P(1.5, 0.3, 0.98, 'solid', { boxes: [[-0.75, 0, -0.03, -0.69, 0.98, 0.03], [0.69, 0, -0.03, 0.75, 0.98, 0.03], [-0.69, 0.82, -0.02, 0.69, 0.9, 0.02]] }), kiosk_c: P(0.5, 0.42, 1.5), trolley: P(0.6, 0.95, 1.02), seats4: P(2.3, 0.62, 0.86, 'chair', { seat: 0.43 }), belt: P(1.25, 0.95, 0.62), bagcart: P(1.4, 0.8, 1.3, 'solid', { boxes: [[-0.7, 0.1, -0.4, 0.7, 0.36, 0.4], [-0.7, 0, -0.4, -0.64, 1.3, 0.4]] }), case_a: P(0.68, 0.44, 0.27, 'small'), case_b: P(0.5, 0.36, 0.24, 'small'),
  rail: P(1.35, 0.55, 1.42), dummy: P(0.5, 0.36, 1.82), shelf_c: P(1.2, 0.38, 2.15), desk_p: P(1.5, 0.8, 0.86), phones_s: P(1.3, 0.6, 0.12, 'small'), shoes_s: P(1.3, 0.6, 0.14, 'small'), folded: P(1.3, 0.6, 0.16, 'small'), screen_w: P(1.5, 0.07, 0.88, 'thin', { y: 1.3 }), fascia: P(4.4, 0.1, 0.62, 'thin'), planter_l: P(1.8, 0.8, 1.35), cart_k: P(1.7, 0.95, 2.2, 'solid', { boxes: [[-0.85, 0, -0.475, 0.85, 1.0, 0.475], [-0.8, 1, -0.43, -0.74, 2.2, 0.43], [0.74, 1, -0.43, 0.8, 2.2, 0.43]] }), directory: P(0.95, 0.24, 2.05), banner: P(1.1, 0.03, 0.9, 'thin'), skip: P(1.3, 0.95, 1.2), pallet_i: P(1.2, 0.8, 0.75),
  suitcase: P(0.7, 0.2, 0.5), box: P(0.39, 0.52, 0.34), trash: P(0.5, 0.44, 0.54), ladder: P(0.55, 0.16, 2.0),
  frame_a: P(0.6, 0.03, 0.46, 'thin', { y: 1.35 }), frame_b: P(0.62, 0.09, 0.74, 'thin', { y: 1.2 }), frame_c: P(0.55, 0.03, 0.78, 'thin', { y: 1.15 }), frame_d: P(0.72, 0.04, 0.48, 'thin', { y: 1.35 }), frame_e: P(0.36, 0.03, 0.47, 'thin', { y: 1.35 }), mirror: P(0.5, 0.03, 0.76, 'thin', { y: 1.15 }),
  print_a: P(0.6, 0.03, 0.46, 'thin', { y: 1.35 }), print_b: P(0.62, 0.09, 0.74, 'thin', { y: 1.2 }), print_c: P(0.55, 0.03, 0.78, 'thin', { y: 1.15 }), print_d: P(0.72, 0.04, 0.48, 'thin', { y: 1.35 }), print_e: P(0.36, 0.03, 0.47, 'thin', { y: 1.35 }),
};
// Boxes [x0,y0,z0,x1,y1,z1] around the middle of the item, front towards +z. Used for light, bodies and bullets.
export function boxesOf(k) {
  const c = CATALOG[k], x = c.w / 2, z = c.d / 2, h = c.h;
  if (c.boxes) return c.boxes; switch (c.form) {
    case 'pane': return [[-x, 0, -z, x, c.low, z, 'metal'], [-x, c.low, -z * 0.3, x, h - 0.08, z * 0.3, 'glass'], [-x, h - 0.08, -z, x, h, z, 'metal']];
    case 'table': { const l = 0.06, t = 0.05; return [[-x, h - t, -z, x, h, z], [-x, 0, -z, -x + l, h - t, -z + l], [x - l, 0, -z, x, h - t, -z + l], [-x, 0, z - l, -x + l, h - t, z], [x - l, 0, z - l, x, h - t, z]]; }
    case 'chair': { const s = c.seat, b = Math.min(0.2, c.d * 0.25); return c.w > 0.6 ? [[-x, 0.08, -z, x, s, z], [-x, s, -z, x, h, -z + b], [-x, s, -z, -x + 0.12, s + 0.2, z], [x - 0.12, s, -z, x, s + 0.2, z]] : [[-x, s - 0.07, -z, x, s, z], [-x, s, -z, x, h, -z + 0.08], [-x, 0, -z, -x + 0.05, s, -z + 0.05], [x - 0.05, 0, -z, x, s, -z + 0.05], [-x, 0, z - 0.05, -x + 0.05, s, z], [x - 0.05, 0, z - 0.05, x, s, z]]; }
    case 'bed': return [[-x, 0.1, -z, x, c.seat, z], [-x, 0, -z, x, h, -z + 0.08]];
    case 'shelf': return [[-x, 0, -z, x, h, -z + 0.04], [-x, 0, -z, -x + 0.04, h, z], [x - 0.04, 0, -z, x, h, z], ...[0.05, 0.27, 0.5, 0.73, 0.97].map((f) => [-x, h * f - 0.02, -z, x, h * f + 0.02, z])];
    case 'lamp': return [[-0.13, 0, -0.13, 0.13, 0.04, 0.13], [-0.02, 0, -0.02, 0.02, h, 0.02]];
    default: return [[-x, 0, -z, x, h, z]];
  }
}
