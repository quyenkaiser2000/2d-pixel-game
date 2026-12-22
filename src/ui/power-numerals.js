// Brush numerals share a 60-unit baseline. Dots use a shorter advance.
const strokes = {
  0:'M28 2C7 6 -5 49 7 58C24 70 49 26 39 8Q35 1 28 2ZM28 9C43 1 23 56 13 54C5 50 21 11 28 9Z',
  1:'M6 23Q21 12 27 3Q32 0 37 7C28 23 18 48 18 57L10 61Q4 58 10 44L23 17Q13 25 6 23Z',
  2:'M5 21C14 0 42 -5 40 11C38 24 20 36 8 49Q19 46 29 50Q37 52 44 46C39 59 31 62 20 58Q8 54 2 60L-2 52C6 42 33 18 30 11Q28 6 15 20Q8 28 5 21Z',
  3:'M6 14Q18 3 33 2Q46 3 39 14L23 28C53 32 21 68 4 59Q-3 55 2 47C6 61 31 41 24 36Q20 32 11 36L9 31Q22 21 31 10Q18 14 12 19Z',
  4:'M24 1L29 6Q20 17 6 36L21 34L33 10Q37 7 41 13L31 33L43 32L38 39L28 41Q22 53 22 58L14 61Q10 58 17 42L2 46L-2 39Q20 9 24 1Z',
  5:'M16 4Q31 7 46 0Q43 13 19 13L13 27C50 14 34 57 11 60Q-3 62 1 48C5 60 30 39 24 32Q19 28 9 36L4 32Z',
  6:'M41 3Q44 6 41 10Q29 8 14 33C47 11 39 55 14 60C-15 63 15 -1 41 3ZM12 41C3 65 27 50 26 36Q24 31 12 41Z',
  7:'M4 4Q20 9 39 2Q44 2 45 9C32 23 17 46 15 58L7 61C0 57 13 36 34 12Q0 23 4 4Z',
  8:'M22 28C-1 11 33 -7 41 6Q48 17 28 29C52 48 12 69 2 57Q-6 45 22 28ZM25 24C48 4 13 4 25 24ZM23 34C-10 61 37 58 23 34Z',
  9:'M30 31C3 54 0 14 28 3C59 -7 29 56 4 61Q11 55 30 31ZM32 21C43 -4 14 14 17 29Q20 34 32 21Z',
  '.':'M1 56Q6 46 12 51Q16 58 4 61Z'
};

export function drawPower(field, value) {
  if (field.textContent === value) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const title = document.createElementNS(svg.namespaceURI,'title');
  title.textContent = value;
  svg.append(title);
  let x = 4;
  for (const char of value) {
    if (!Object.hasOwn(strokes,char)) {
      field.textContent = value;
      return;
    }
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',strokes[char]);
    path.setAttribute('transform','translate('+x+' 2)');
    svg.append(path);
    x += char === '.' ? 17 : 48;
  }
  svg.setAttribute('viewBox','0 0 '+(x+3)+' 66');
  field.replaceChildren(svg);
}
