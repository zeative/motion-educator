// One overview image of the three brand kits: logo, YouTube banner, X header and a cover per channel.
import path from "node:path";
import { ROOT, PAL, render, done, dataURL } from "./lib.mjs";
const C = [["engineering", "skyscraper"], ["wildlife", "camel"], ["history", "aqueduct"]];
const col = (ch, film, i) => {
  const b = path.join(ROOT, ch, "brand"), x = 30 + i * 640;
  return `<div style="position:absolute;left:${x}px;top:24px;width:610px;font:800 30px Poppins;color:#fff">${PAL[ch].name}</div>
  <img src="${dataURL(path.join(b, "logo.png"))}" style="position:absolute;left:${x}px;top:78px;width:150px;height:150px;border-radius:50%">
  <img src="${dataURL(path.join(b, "logo.png"))}" style="position:absolute;left:${x + 170}px;top:181px;width:48px;height:48px;border-radius:50%">
  <img src="${dataURL(path.join(ROOT, ch, film, "cover.jpg"))}" style="position:absolute;left:${x + 400}px;top:78px;width:210px;height:373px;border-radius:10px">
  <img src="${dataURL(path.join(b, "banner-youtube.png"))}" style="position:absolute;left:${x}px;top:470px;width:610px;height:343px;border-radius:6px">
  <img src="${dataURL(path.join(b, "header-x.png"))}" style="position:absolute;left:${x}px;top:830px;width:610px;height:203px;border-radius:6px">`;
};
const out = process.argv[2] || path.join(ROOT, "brand", "board.png");
await render({ body: `<div style="position:absolute;inset:0;background:#202124"></div>${C.map(([c, f], i) => col(c, f, i)).join("")}
  <div style="position:absolute;left:30px;top:1052px;font:600 20px Poppins;color:#9aa0a6">logo (150 px and 48 px) · cover 1080×1920 · YouTube banner 2560×1440 · X header 1500×500</div>`, width: 1950, height: 1090, out });
await done();
console.log(out);
