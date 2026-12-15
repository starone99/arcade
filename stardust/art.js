'use strict';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const poses = new Map();
function workPose(id, duration) {
  if (reducedMotion.matches || document.hidden) return;
  const actor = document.getElementById(id);
  clearTimeout(poses.get(id));
  actor.classList.add('sending');
  poses.set(id, setTimeout(() => actor.classList.remove('sending'), duration));
}
function motion(selector, frames, duration) {
  const element = document.querySelector(selector);
  if (!element?.animate || reducedMotion.matches || document.hidden) return;
  element.getAnimations().forEach(animation => animation.cancel());
  element.animate(frames, {duration, easing:'ease-out'});
}

function flecks(x, y, count, radius) {
  if (reducedMotion.matches || document.hidden || !Element.prototype.animate) return;
  const layer = document.getElementById('burst');
  const reach = layer.clientWidth * radius;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('i');
    const angle = Math.PI * 2 * i / count + .08;
    const distance = reach * (.62 + Math.random() * .38);
    const dx = distance * Math.cos(angle);
    const dy = distance * Math.sin(angle);
    dot.style.left = x + '%';
    dot.style.top = y + '%';
    dot.style.backgroundColor = ['#ffcc54','#fff8d7','#ff8e75','#88f2da'][i % 4];
    layer.append(dot);
    dot.animate([
      {transform:'scale(.4)', opacity:0},
      {transform:'translate(' + dx * .5 + 'px,' + dy * .55 + 'px) scale(1.3) rotate(35deg)', opacity:1, offset:.3},
      {transform:'translate(' + dx + 'px,' + (dy + reach * .30) + 'px) scale(.45) rotate(130deg)', opacity:0}
    ], {duration:440 + Math.random() * 260, easing:'ease-out'}).finished.then(() => dot.remove(), () => dot.remove());
  }
}

function animateDelivery(ready = false) {
  workPose('retriever', ready ? 510 : 400);
  motion('#retriever .sprite span', [
    {transform:'none'}, {transform:'translate(-4%,-3%) rotate(-5deg)', offset:.25},
    {transform:'translate(5%,1%) rotate(4deg)', offset:.55}, {transform:'none'}
  ], ready ? 550 : 460);
  if (ready) {
    flecks(74, 69, 11, .19);
    motion('#maltese .sprite span', [{transform:'rotate(5deg)'},{transform:'none'}], 390);
  } else {
    motion('#autoGain', [{transform:'translateY(7px)',opacity:0},{transform:'none',opacity:1,offset:.2},
      {transform:'translateY(-6px)',opacity:1,offset:.8},{transform:'translateY(-10px)',opacity:0}], 850);
  }
}

function animateStamp(perfect, express) {
  if (reducedMotion.matches || document.hidden) return;
  workPose('maltese', 280);
  motion('#maltese .sprite span', [
    {transform:'translateY(-1%) rotate(-2deg)'},
    {transform:'translateY(2%) rotate(2deg)',offset:.25},
    {transform:'translateY(-1%)',offset:.7},{transform:'none'}
  ], 380);
  const scene = document.getElementById('scene');
  const dx = scene.clientWidth / 100, dy = scene.clientHeight / 100;
  const offset = (x, y) => 'translate(' + x * dx + 'px,' + -y * dy + 'px) ';
  motion('#letter', [
    {opacity:0,transform:offset(0,0) + 'rotate(-14deg) scale(.45)'},
    {opacity:1,transform:offset(4,6) + 'rotate(-14deg)',offset:.2},
    {opacity:1,transform:offset(13,perfect ? 18 : 12) + 'rotate(6deg)',offset:.52},
    {opacity:0,transform:offset(27,10) + 'rotate(18deg) scale(.65)'}
  ], 440);
  if (perfect) flecks(36, 81, express ? 12 : 7, express ? .15 : .1);
  if (express) flecks(68, 67, 9, .19);
}

function stampStop(id) {
  motion('#' + id + ' .stamp, #' + id + ' .kit, #' + id + ' b',
    [{transform:'rotate(-6deg) scale(1.18)'},{transform:'rotate(3deg) scale(.96)',offset:.5},{transform:'none'}], 400);
}

function celebrateStar() {
  flecks(71, 84, 6, .085);
  motion('#retriever .nameplate', [
    {transform:'translateX(-50%)'},
    {transform:'translate(-50%,-8%) scale(1.09)',offset:.35},
    {transform:'translateX(-50%)'}
  ], 360);
}

function celebrate() {
  flecks(22, 43, 16, .28);
  flecks(77, 37, 16, .28);
  const offset = 'translateX(var(--shift,-50%)) ';
  motion('#spark', [
    {transform:offset + 'rotate(-10deg) scale(1.12)',opacity:0},
    {transform:offset + 'rotate(-1deg) scale(.97)',opacity:1,offset:.4},
    {transform:offset + 'rotate(-3deg)'}
  ], 380);
  motion('#highFive', [
    {transform:'translateY(2%)'},
    {transform:'translateY(-7%)',offset:.38},
    {transform:'translateY(1%)',offset:.78},
    {transform:'none'}
  ], 510);
}
