// Demo text with mistakes planted on purpose, to show what each check finds.
// Invented notice. Not a real building, and not a translation sample.

const english = [
  "Notice to all tenants",
  "The water will be off on Tuesday, March 9, from 9:00 to 14:30.",
  "Please fill at least 2 containers with water the night before.",
  "Do not use the elevator during the work.",
  "The parking garage stays open.",
  "Do you need help? Call {office_phone}.",
  "Your rent of $1,250 is still due on March 1.",
  "Do not use the elevator during the work.",
  "Thank you for your patience.",
];

const targets = {
  ps: [
    "د ټولو کرایه‌نشینو لپاره خبرتیا",
    "د سه‌شنبې په ورځ، د مارچ په ۹مه، اوبه له ۹:۰۰ تر ۱۳:۳۰ بجو پورې بندې وي.",
    "مهرباني وکړئ یوه شپه مخکې لږ تر لږه 2 لوښي له اوبو ډک کړئ.",
    "د کار پر مهال له لفټ څخه ګټه واخلئ.",
    "پارکینگ خلاص پاتې كېږي.",
    "مرستې ته اړتیا لرئ? دفتر ته زنګ ووهئ.",
    "ستاسو د ۱٬۲۵۰ ډالرو rent لا هم باید د مارچ په ۱مه ورکړل شي.",
    "د کار پر مهال له لفټ څخه ګټه مه اخلئ.",
    "ستاسو له زغم څخه مننه.",
  ],
  prs: [
    "اطلاعیه برای همه کرایه‌نشینان",
    "روز سه‌شنبه، ۹ مارچ، آب از ساعت ۹:۰۰ تا ۱۴:۳۰ قطع می باشد.",
    "لطفاً شب قبل حداقل ۲ ظرف را از آب پر کنید.",
    "در جریان کار از لفت استفاده کنید.",
    "پاركينگ باز می‌ماند.",
    "به کمک نیاز دارید? به {office_phone} زنگ بزنید.",
    "کرایه شما به مبلغ ۱٬۵۲۰ دالر هنوز هم باید تا ۱ مارچ پرداخت شود.",
    "در جریان کار از آسانسور استفاده نکنید.",
    "از صبر و حوصله شما مننه.",
  ],
};

export const demoGlossary = () => [
  { en: "tenant", ps: "کرایه‌نشین", prs: "کرایه‌نشین" },
  { en: "elevator", ps: "لفټ", prs: "لفت" },
  { en: "rent", ps: "کرایه", prs: "کرایه" },
];

export const demoSegments = (lang) => english.map((source, i) => ({ source, target: targets[lang][i] }));
