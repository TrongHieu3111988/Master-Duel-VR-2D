export const W = 1600, H = 900, TAU = Math.PI * 2;
export function box(c,x,y,w,h,color) {
 c.fillStyle=color;
 c.fillRect(x,y,w,h);
}
export function path(c,points,color,width=0) {
 c.beginPath();
 c.moveTo(...points[0]);
 for (let i=1;i<points.length;i++) c.lineTo(...points[i]);
 if (width) {
  c.lineWidth=width;
  c.strokeStyle=color;
  c.stroke();
 } else {
  c.closePath();
  c.fillStyle=color;
  c.fill();
 }
}
export function oval(c,x,y,rx,ry,color,width=0,angle=0) {
 if (rx<=0||ry<=0) return;
 c.beginPath();
 c.ellipse(x,y,rx,ry,angle,0,TAU);
 if (width) {
  c.lineWidth=width;
  c.strokeStyle=color;
  c.stroke();
 } else {
  c.fillStyle=color;
  c.fill();
 }
}
export function label(c,value,x,y,size,color='#f2f7fa',align='left',weight=600) {
 c.font=weight+' '+size+'px system-ui, sans-serif';
 c.textAlign=align;
 c.textBaseline='middle';
 c.fillStyle=color;
 c.fillText(value,x,y);
}
export function random(n) {
 n=Math.imul(n^0x9e3779b9,0x85ebca6b);
 n=Math.imul(n^(n>>>13),0xc2b2ae35);
 return ((n^(n>>>16))>>>0)/4294967296;
}
export function gradient(c,y0,y1,stops) {
 const g=c.createLinearGradient(0,y0,0,y1);
 for (const [position,color] of stops) g.addColorStop(position,color);
 return g;
}
export function panel(c,x,y,w,h,accent='#8ce4f4',opacity='#081421e8') {
 path(c,[[x,y],[x+w-14,y],[x+w,y+14],[x+w,y+h],[x+14,y+h],[x,y+h-14]],opacity);
 path(c,[[x,y+20],[x,y],[x+36,y]],accent,2);
 path(c,[[x+w-39,y+h],[x+w,y+h],[x+w,y+h-13]],accent,1);
}
