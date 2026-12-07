-- Nomes de conta e categoria passam a ser únicos por usuário sem diferenciar maiúsculas.
-- Duplicados antigos não são apagados: o mais antigo mantém o nome e os demais ganham "[dup id]" no final,
-- um sufixo que ninguém digitaria por conta própria, para não colidir com um nome existente.
-- O left(nome, 34) garante que nome + " [dup id]" caiba nos 60 caracteres, mesmo com o maior id possível.
UPDATE conta repetida
SET nome = left(repetida.nome, 34) || ' [dup ' || repetida.id || ']'
WHERE EXISTS (SELECT 1 FROM conta antiga
              WHERE antiga.usuario_id = repetida.usuario_id
                AND lower(antiga.nome) = lower(repetida.nome)
                AND antiga.id < repetida.id);

UPDATE categoria repetida
SET nome = left(repetida.nome, 34) || ' [dup ' || repetida.id || ']'
WHERE EXISTS (SELECT 1 FROM categoria antiga
              WHERE antiga.usuario_id = repetida.usuario_id
                AND lower(antiga.nome) = lower(repetida.nome)
                AND antiga.id < repetida.id);

CREATE UNIQUE INDEX conta_nome_unico_idx ON conta (usuario_id, lower(nome));
CREATE UNIQUE INDEX categoria_nome_unico_idx ON categoria (usuario_id, lower(nome));
