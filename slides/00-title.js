/* Title page: the organisers' own page background, product name and team name. Nothing else. */
Deck.register({
  id: 'title', order: 0, title: 'Title', tag: false, steps: 1, time: [0, 6],
  notes: {
    title: 'Title',
    script: 'Good morning. We are Ohm Sweet Ohm, and this is Evidence Desk.',
    notes: ['Stays on screen while the team walks up. Say one line, then click.', 'Background: the organisers\' slide background (Pitching Training PDF).'],
  },
  html: `
    <img class="tt-bg" src="assets/brand/title-bg.jpg" alt="">
    <h1 class="tt-name"><img src="assets/brand/evidence-desk-wordmark.png" alt="Evidence Desk" width="920" height="82"></h1>
    <p class="tt-team">Ohm Sweet Ohm</p>
    <p class="tt-ch">Market Intelligence</p>`,
});
