export function whatsappLink(phone: string, message = "Hi Positive Print & Promotion, I'd like to get a quote.") {
  const number = phone.replace(/\D/g, "").replace(/^0/, "27");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
