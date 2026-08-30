/// Official USD/AZN peg (1.70) for display-only manat equivalents on USD listings.
const usdAznRate = 1.7;

int usdToAzn(num usd) => (usd * usdAznRate).round();

bool isUsdCurrency(String? currency) =>
    (currency ?? 'AZN').toUpperCase() == 'USD';
