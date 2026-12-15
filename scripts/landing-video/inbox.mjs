// A plain, unbranded mail app for the "the link arrives by email" scene. The letter itself
// is our real welcome email (onb_texts email_welcome_onboard), with a demo name and form id.
const T = {
  de: {
    search: 'In E-Mails suchen', compose: 'Schreiben', folders: ['Posteingang', 'Markiert', 'Gesendet', 'Entwürfe', 'Archiv'],
    to: 'an mich', today: '10:42',
    others: [
      ['Steuerbüro Hansen', 'Unterlagen für das vierte Quartal', 'Guten Tag Frau Berger, anbei die Liste der Belege, die uns noch fehlen …', '09:15'],
      ['Praxisbedarf Nord', 'Ihre Bestellung ist unterwegs', 'Ihre Sendung mit 3 Artikeln wurde heute an den Versanddienstleister übergeben …', 'Gestern'],
      ['Physio-Netzwerk Hamburg', 'Einladung zum Jahrestreffen', 'Liebe Mitglieder, unser Treffen findet am 23. Januar in den Räumen der …', 'Gestern'],
      ['Jonas Berger', 'Fotos vom Wochenende', 'Hab dir die Bilder vom Samstag in den Ordner gelegt, schau mal …', '12. Dez.'],
    ],
  },
  en: {
    search: 'Search mail', compose: 'Compose', folders: ['Inbox', 'Starred', 'Sent', 'Drafts', 'Archive'],
    to: 'to me', today: '10:42',
    others: [
      ['Hansen Tax Advisors', 'Documents for the fourth quarter', 'Dear Ms Berger, attached is the list of receipts we are still missing …', '09:15'],
      ['Practice Supplies North', 'Your order is on its way', 'Your parcel with 3 items was handed to the carrier today …', 'Yesterday'],
      ['Physio Network Hamburg', 'Invitation to the annual meeting', 'Dear members, this year our meeting takes place on 23 January at …', 'Yesterday'],
      ['Jonas Berger', 'Photos from the weekend', 'Put the pictures from Saturday in the folder, have a look …', '12 Dec'],
    ],
  },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function inboxHtml({ locale, subject, body, link }) {
  const t = T[locale];
  const preview = body.replace(/\s+/g, ' ').slice(0, 110) + ' …';
  const rows = [['IntelliPaaS Web Studio', subject, preview, t.today, true], ...t.others].map(
    ([from, subj, prev, when, unread], i) => `
    <div class="row ${unread ? 'unread' : ''}" ${i === 0 ? 'id="first"' : ''}>
      <span class="box"></span><span class="from">${esc(from)}</span>
      <span class="text"><b>${esc(subj)}</b><span class="prev"> – ${esc(prev)}</span></span>
      <span class="when">${esc(when)}</span>
    </div>`,
  ).join('');
  const paragraphs = body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => (p === link ? `<p><a id="link" href="#">${esc(p)}</a></p>` : `<p>${esc(p).replace(/\n/g, '<br>')}</p>`))
    .join('');
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><title>Mail</title><style>
  *{box-sizing:border-box} body{margin:0;font-family:"Segoe UI",system-ui,sans-serif;background:#F3F4F7;color:#1F2330;height:100vh;display:flex;flex-direction:column}
  header{height:64px;display:flex;align-items:center;gap:16px;padding:0 24px}
  .logo{width:212px;display:flex;align-items:center;gap:10px;font-weight:600;font-size:18px;color:#3A3F52}
  .logo i{width:28px;height:22px;border-radius:4px;border:2px solid #5B6275;position:relative}
  .logo i:after{content:"";position:absolute;left:3px;right:3px;top:3px;height:8px;border-bottom:2px solid #5B6275;border-left:2px solid transparent;transform:skewY(0)}
  .search{flex:1;max-width:720px;height:46px;border-radius:8px;background:#E6E8EE;display:flex;align-items:center;padding:0 18px;color:#6B7083;font-size:15px}
  .avatar{margin-left:auto;width:34px;height:34px;border-radius:50%;background:#7B6CD9;color:#fff;display:grid;place-items:center;font-weight:600}
  main{flex:1;display:flex;min-height:0}
  nav{width:236px;padding:6px 12px 0 12px}
  .compose{display:inline-flex;align-items:center;gap:10px;background:#fff;border-radius:8px;padding:16px 22px;font-weight:600;font-size:14px;box-shadow:0 1px 2px rgba(0,0,0,.08);margin-bottom:14px}
  .folder{height:34px;display:flex;align-items:center;padding:0 14px;border-radius:6px;font-size:14px;color:#3A3F52}
  .folder.on{background:#DCDFF3;font-weight:600;color:#1F2330}
  .folder .n{margin-left:auto;font-size:12.5px}
  section{flex:1;background:#fff;border-radius:8px;margin:0 16px 16px 0;overflow:hidden;position:relative}
  .toolbar{height:48px;border-bottom:1px solid #ECEDF2;display:flex;align-items:center;padding:0 18px;gap:18px;color:#6B7083;font-size:13px}
  .row{height:44px;display:flex;align-items:center;gap:14px;padding:0 18px;border-bottom:1px solid #F0F1F5;font-size:14px;color:#3A3F52;cursor:pointer}
  .row.unread{background:#fff;color:#111}
  .row:not(.unread){background:#F8F9FB}
  .row:hover{box-shadow:inset 0 -1px 0 #E2E4EC,0 1px 3px rgba(0,0,0,.12);position:relative;z-index:1}
  .box{width:15px;height:15px;border:1.5px solid #A3A8B8;border-radius:3px;flex:none}
  .from{width:200px;flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .row:not(.unread) b{font-weight:400}
  .unread .from{font-weight:700}
  .text{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .prev{color:#6B7083}
  .when{flex:none;font-size:12.5px;width:76px;text-align:right}
  .unread .when{font-weight:700}
  #mail{position:absolute;inset:0;background:#fff;padding:26px 56px;display:none;overflow:auto}
  #mail.open{display:block}
  #mail h1{font-size:22px;font-weight:400;margin:0 0 22px}
  .sender{display:flex;align-items:center;gap:12px;margin-bottom:26px}
  .sender .pic{width:40px;height:40px;border-radius:50%;background:#16112B;display:grid;place-items:center;color:#fff;font-weight:700;font-size:15px}
  .sender .who{font-size:14px} .sender .who b{font-weight:600} .sender .who span{color:#6B7083;font-size:12.5px}
  .sender .when{margin-left:auto;color:#6B7083;font-weight:400}
  .body{max-width:640px;font-size:14.5px;line-height:1.6;color:#1F2330}
  .body p{margin:0 0 13px}
  .body a{color:#1E5EFF;word-break:break-all}
  .body a:hover{text-decoration:underline}
  </style></head><body>
  <header><div class="logo"><i></i>Mail</div><div class="search">${esc(t.search)}</div><div class="avatar">L</div></header>
  <main>
    <nav><div class="compose">✎&nbsp; ${esc(t.compose)}</div>
      ${t.folders.map((f, i) => `<div class="folder ${i === 0 ? 'on' : ''}">${esc(f)}${i === 0 ? '<span class="n">1</span>' : ''}</div>`).join('')}
    </nav>
    <section><div class="toolbar"><span class="box"></span><span>↻</span><span>⋮</span><span style="margin-left:auto">1–5</span></div>
      ${rows}
      <div id="mail"><h1>${esc(subject)}</h1>
        <div class="sender"><span class="pic">W</span><span class="who"><b>IntelliPaaS Web Studio</b> <span>&lt;no-reply@intellipaas.io&gt;</span><br><span>${esc(t.to)}</span></span><span class="when">${esc(t.today)}</span></div>
        <div class="body">${paragraphs}</div>
      </div>
    </section>
  </main><script>document.getElementById('first').onclick=()=>{document.getElementById('mail').classList.add('open');document.querySelector('.folder .n').remove()}</script></body></html>`;
}
