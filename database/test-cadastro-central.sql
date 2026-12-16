-- Rodar apenas no banco de homologação após 001-cadastro-central.sql.
-- Todas as alterações são revertidas.
BEGIN;
DO $test$
DECLARE
  uid uuid;
  probe_email text := 'dpi-teste-' || gen_random_uuid()::text || '@example.invalid';
BEGIN
  INSERT INTO dpi_private.players(email,nickname,role,privacy_version)
    VALUES(probe_email,'Participante fictício','academic','teste') RETURNING id INTO uid;
  BEGIN
    INSERT INTO dpi_private.players(email,nickname,role,privacy_version)
      VALUES(probe_email,'Outro fictício','academic','teste');
    RAISE EXCEPTION 'Falha: email duplicado aceito';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO dpi_private.players(email,nickname,role,privacy_version)
      VALUES(upper(probe_email),'Outro fictício','academic','teste');
    RAISE EXCEPTION 'Falha: email não normalizado aceito';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO dpi_private.players(email,nickname,role,privacy_version)
      VALUES('vet-'||probe_email,'Vet fictício','vet','teste');
    RAISE EXCEPTION 'Falha: veterinário sem CRMV/UF aceito';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  INSERT INTO dpi_private.players(email,nickname,role,crmv,uf,privacy_version)
    VALUES('vet-'||probe_email,'Vet fictício','vet','12345','CE','teste');
  INSERT INTO dpi_private.player_sessions(token_hash,player_id,expires_at)
    VALUES(decode(repeat('01',32),'hex'),uid,now()+interval '1 day');
  BEGIN
    INSERT INTO dpi_private.player_sessions(token_hash,player_id,expires_at)
      VALUES(decode('01','hex'),uid,now()+interval '1 day');
    RAISE EXCEPTION 'Falha: tamanho de hash de sessão inválido aceito';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  IF (SELECT email_verified_at IS NOT NULL FROM dpi_private.players WHERE id=uid) THEN
    RAISE EXCEPTION 'Falha: email fictício indevidamente verificado';
  END IF;
  RAISE NOTICE 'Verificações de integridade concluídas.';
END;
$test$;
ROLLBACK;
