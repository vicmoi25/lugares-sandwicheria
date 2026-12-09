/* =============================================================
   Lugares Sandwichería — datos de la marca
   Edita aquí precios, horarios y contacto. La página (index.html)
   también tiene el texto escrito a mano para que se lea sin JS:
   si cambias un precio, cámbialo en los dos sitios.
   ============================================================= */
(function () {
  "use strict";
  window.__BRAND__ = {
    name: "Lugares Sandwichería",
    slogan: "Todo el Perú en un sánguche",
    address: "Av. Ernesto Diez Canseco 347, Miraflores 15074, Lima",
    phone: "970 565 529",
    whatsapp: "51970565529",
    timezone: "America/Lima",

    // Minutos desde medianoche. Un cierre > 1440 significa "después de medianoche".
    // 0 = domingo … 6 = sábado
    hours: {
      0: null,
      1: [570, 1380],
      2: [570, 1380],
      3: [570, 1380],
      4: [570, 1500],
      5: [570, 1500],
      6: [960, 1500]
    },

    comboPrice: 9,
    comboLabel: "papas nativas junior + limonada clásica 8 oz",

    // Carta (precios en soles)
    items: {
      "pulled-pork":   { name: "Pulled Pork",           price: 22, sandwich: true },
      "pollo":         { name: "Pollo deshilachado",    price: 20, sandwich: true },
      "chicharron":    { name: "Chicharrón",            price: 22, sandwich: true },
      "butifarra":     { name: "Butifarra",             price: 21, sandwich: true },
      "lechon":        { name: "Lechón",                price: 21, sandwich: true },
      "lomo-saltado":  { name: "Lomo saltado",          price: 28, sandwich: true },
      "veggie":        { name: "Veggie",                price: 18, sandwich: true },

      "papas-junior":  { name: "Papas nativas junior",  price: 7 },
      "papas-grande":  { name: "Papas nativas grande",  price: 10 },
      "camote":        { name: "Camote frito",          price: 8 },
      "topping":       { name: "Topping extra",         price: 3 },

      "limonada":      { name: "Limonada clásica 12 oz",       price: 9 },
      "limonada-hl":   { name: "Limonada de hierba luisa 12 oz", price: 11 },
      "maracuya":      { name: "Maracuyá 12 oz",               price: 9 },
      "gaseosa":       { name: "Gaseosa",                      price: 7 },
      "agua":          { name: "Agua",                         price: 6 },
      "jugo-1":        { name: "Jugo (papaya, piña o fresa)",  price: 9 },
      "jugo-2":        { name: "Jugo (lúcuma, arándanos o mango)", price: 11 },
      "jugo-mix":      { name: "Jugo mix de 2 frutas",         price: 12 },
      "americano":     { name: "Café americano",               price: 8 },
      "espresso":      { name: "Café espresso",                price: 7 },
      "cafe-leche":    { name: "Café con leche",               price: 11 },
      "infusion":      { name: "Infusión",                     price: 7 },
      "cerveza":       { name: "Cerveza",                      price: 15 }
    }
  };
})();
