-- The "importer-help" info page (/komek/idxalcilar) is retired together with the
-- single-type Avtosalon model: there is no separate "importer" account type any
-- more, only the Diler / Distributor roles. Its classpath seed file is deleted,
-- so drop any rows a previous seed left behind (revisions cascade on delete).
DELETE FROM content_pages WHERE page_id = 'importer-help';
