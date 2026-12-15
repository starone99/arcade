'use strict';

function regionLetters(r) {
  return [null,deepLetters,dewLetters,iceLetters,cloudLetters,rainLetters][r];
}

const landscapes = [null,
  {id:'deep', mail:'해저 편지', badge:'등불', rule:'금빛 3연속마다 목표의 3% 추가', intro:'먼저 마중 나간 납작이를 따라 꺼진 등불을 밝혀요.', end:'1,800 m 아래, 모든 창에 불이 켜졌어요.', spaces:[4,1,3]},
  {id:'dew', mail:'꽃잎 편지', badge:'꽃잎', rule:'함께 배달할 때 목표의 4% 추가', intro:'아침마다 꽃을 놓친 달팽이가 저녁에 집을 나섰어요.', end:'한밤의 정원에 달맞이꽃이 활짝 피었어요.', spaces:[3,2,1,2]},
  {id:'ice', mail:'차창 편지', badge:'승차권', rule:'자동 배달량 2배', intro:'눈 속의 장난감 기차에 작은 오로라가 올라탔어요.', end:'꼬마 기차가 오로라를 싣고 종점에 도착했어요.', spaces:[1,3,2,2]},
  {id:'cloud', mail:'바람 편지', badge:'깃털', rule:'금빛 2연속마다 목표의 2% 추가', intro:'아직 날지 못하는 막내 제비가 연을 띄웠어요.', end:'막내 제비가 연을 따라 첫 비행에 성공했어요.', spaces:[2,2,4]},
  {id:'rain', mail:'빗방울 편지', badge:'빗방울', rule:'금빛 칸이 넓어지고 경유지마다 금빛 확정', intro:'비가 와야 목소리가 나는 개구리의 그림자극이 열려요.', end:'마지막 빗방울까지 잎사귀 무대를 두드렸어요.', spaces:[2,2,2,2]}
];

function regionPromise(r) {
  const initials = regionLetters(r).map(entry=>entry.title[0]);
  return landscapes[r].spaces.map(n=>initials.splice(0,n).join('')).join(' ')+'.';
}
