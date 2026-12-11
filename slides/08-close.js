/* Close: the before/after in one picture. One line of time, two states: first the questions arrive and the answer trails behind,
   then our message moves in front of them. Same marks, only their order changes. Then thank you. */
(function () {
  'use strict';
  const qs = [0, 1, 2, 3, 4, 5, 6, 7];
  Deck.register({
    id: 'close', order: 8, title: 'Close', steps: 3, time: [164, 180],
    notes: {
      title: 'Close',
      script: 'Today, the questions come first and the answer comes late.\n\nWith Evidence Desk, the message comes first. So whoever calls, and whatever their role, the team already knows.\n\nThank you. We look forward to your questions.',
      notes: [
        'Orange is our message, dark marks are customer questions: the same meaning as on the phone slides.',
        'The line shows order only, not measured minutes. Do not quote a time saving: we have not measured one.',
        'Press H for the hidden technical slide during questions, H again to come back.',
      ],
    },
    html: `
      <h2 class="cl-line h1" data-b="0" data-b-out="1">Questions first.<br>Answer later.</h2>
      <h2 class="cl-line h1" data-b="1" data-b-out="2">Answer first.<br>Ready for every question.</h2>
      <h2 class="cl-line h-hero" data-b="2">Thank you.</h2>
      <div class="cl-track" data-b="0" aria-hidden="true">
        <i class="cl-rule"></i>
        ${qs.map(i => `<b class="cl-q" style="--i:${i}"></b>`).join('')}
        <b class="cl-a"></b>
      </div>
      <p class="cl-key label" data-b="0" data-b-out="2"><span><i class="k-a"></i>Evidence Desk</span><span><i class="k-q"></i>Customer questions</span></p>
      <p class="cl-team lead" data-b="2">Ohm Sweet Ohm</p>`,
  });
})();
