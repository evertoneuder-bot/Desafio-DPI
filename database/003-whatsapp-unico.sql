-- Somente banco Neon de homologação (Preview). Nenhum dado é excluído ou reescrito.
-- Se houver duplicidades existentes, a operação inteira é abortada; revisar os registros
-- com o responsável antes de repetir. Não exibe números nem e-mails.
DO $dpi$
DECLARE duplicate_groups integer;
BEGIN
 LOCK TABLE dpi_private.players IN SHARE ROW EXCLUSIVE MODE;
 SELECT count(*) INTO duplicate_groups FROM (
  SELECT CASE WHEN length(whatsapp) IN (10,11) THEN '55'||whatsapp ELSE whatsapp END AS canonical
  FROM dpi_private.players WHERE whatsapp IS NOT NULL
  GROUP BY 1 HAVING count(*)>1
 ) AS duplicates;
 IF duplicate_groups>0 THEN
  RAISE EXCEPTION 'Há % grupo(s) de WhatsApps duplicados. Nenhum cadastro foi alterado. Revisar antes de aplicar.',duplicate_groups;
 END IF;
 CREATE UNIQUE INDEX IF NOT EXISTS dpi_players_whatsapp_unique_idx
  ON dpi_private.players ((CASE WHEN length(whatsapp) IN (10,11) THEN '55'||whatsapp ELSE whatsapp END))
  WHERE whatsapp IS NOT NULL;
END $dpi$;
