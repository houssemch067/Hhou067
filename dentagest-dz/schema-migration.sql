-- Cloud du cabinet, cabinet à plusieurs praticiens : praticien de chaque rendez-vous, encaissement et devis
-- (copie en clair de l'identifiant du praticien, pour que le serveur sépare les agendas et caisses des dentistes).
ALTER TABLE records ADD COLUMN pr TEXT;
