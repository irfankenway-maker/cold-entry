// The packed models: public/data/props.bin and props.json, made by tools/pack.py.
export function openLib(j, buf) { const stride = 24; return { ...j, stride, view: new DataView(buf), index: new Uint16Array(buf.slice(j.verts * stride, j.verts * stride + j.index * 2)) }; }
