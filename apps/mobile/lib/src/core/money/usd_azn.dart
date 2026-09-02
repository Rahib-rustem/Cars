/// Official exchange rates for display-only manat equivalents on foreign listings (USD / EUR).
const usdAznRate = 1.7;
const eurAznRate = 1.85;

int usdToAzn(num usd) => (usd * usdAznRate).round();
int eurToAzn(num eur) => (eur * eurAznRate).round();

int? foreignToAzn(num price, String? currency) {
  final c = (currency ?? 'AZN').toUpperCase();
  if (c == 'USD') return usdToAzn(price);
  if (c == 'EUR') return eurToAzn(price);
  return null;
}

bool isForeignCurrency(String? currency) {
  final c = (currency ?? 'AZN').toUpperCase();
  return c == 'USD' || c == 'EUR';
}

bool isUsdCurrency(String? currency) =>
    (currency ?? 'AZN').toUpperCase() == 'USD';
