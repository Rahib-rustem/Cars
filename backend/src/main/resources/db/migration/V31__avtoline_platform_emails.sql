-- Brand emails: Avtoline (@avtoline.az), never cars.az
UPDATE platform_settings
SET value = 'support@avtoline.az',
    description = 'Main support email'
WHERE key = 'support_email';

UPDATE platform_settings
SET value = 'abuse@avtoline.az',
    description = 'Abuse/report email'
WHERE key = 'abuse_email';

UPDATE platform_settings
SET value = 'dealers@avtoline.az',
    description = 'Dealer support email'
WHERE key = 'dealers_email';
