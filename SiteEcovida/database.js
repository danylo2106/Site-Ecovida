const sqlite3 = require('sqlite3').verbose();
const path = require('path');


const dbPath = path.join(__dirname, 'ecovida.db');


const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Erro crítico ao conectar no banco:', err.message);
  } else {
    console.log('✅ Banco de dados conectado com sucesso!');
    db.run("PRAGMA foreign_keys = ON;");
  }
});

function inicializarTabelas() {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        senha TEXT NOT NULL,
        reset_token TEXT,
        reset_token_expiracao TEXT
      )
    `, (err) => {
      if (err) {
        console.error('Erro ao criar tabela de usuários:', err.message);
      } else {
        db.all("PRAGMA table_info(usuarios)", (pragmaErr, columns) => {
          if (!pragmaErr && columns) {
            const temToken = columns.some(col => col.name === 'reset_token');
            const temExpiracao = columns.some(col => col.name === 'reset_token_expiracao');

            if (!temToken) {
              db.run("ALTER TABLE usuarios ADD COLUMN reset_token TEXT", (alterErr) => {
                if (alterErr) console.error('Erro ao adicionar coluna reset_token:', alterErr.message);
                else console.log('🔄 Coluna reset_token adicionada com sucesso!');
              });
            }
            if (!temExpiracao) {
              db.run("ALTER TABLE usuarios ADD COLUMN reset_token_expiracao TEXT", (alterErr) => {
                if (alterErr) console.error('Erro ao adicionar coluna reset_token_expiracao:', alterErr.message);
                else console.log('🔄 Coluna reset_token_expiracao adicionada com sucesso!');
              });
            }
          }
        });
      }
    });

    db.run(`
      CREATE TABLE IF NOT EXISTS mensagens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        email TEXT NOT NULL,
        mensagem TEXT NOT NULL,
        data_envio TEXT NOT NULL
      )
    `, (err) => {
      if (err) console.error('Erro ao criar tabela de mensagens:', err.message);
    });

    db.run("DROP TABLE IF EXISTS posts");
    db.run("DROP TABLE IF EXISTS post_likes");

    db.run(`
      CREATE TABLE IF NOT EXISTS comunidades (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        estado TEXT NOT NULL,
        cidade TEXT NOT NULL,
        categoria TEXT NOT NULL,
        descricao TEXT NOT NULL,
        contato TEXT NOT NULL,
        membros_ativos INTEGER DEFAULT 15,
        criador_id INTEGER,
        FOREIGN KEY (criador_id) REFERENCES usuarios(id) ON DELETE SET NULL
      )
    `, (err) => {
      if (err) {
        console.error('Erro ao criar tabela de comunidades:', err.message);
      } else {
        db.get(`SELECT COUNT(*) as count FROM comunidades`, [], (countErr, row) => {
          if (!countErr && row.count === 0) {
            const stmt = db.prepare(`
              INSERT INTO comunidades (nome, estado, cidade, categoria, descricao, contato, membros_ativos, criador_id) 
              VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
            `);

            const seedData = [
              ['Ecovila Clareando', 'SP', 'Piracaia', 'Ecovila', 'Uma ecovila focada em permacultura, bioconstrução e convivência harmônica com a natureza.', 'https://www.clareando.com.br', 42],
              ['Horta das Corujas', 'SP', 'São Paulo', 'Horta Comunitária', 'Horta urbana comunitária aberta ao público, promovendo agricultura urbana e educação ambiental.', 'https://www.facebook.com/hortadascorujas', 120],
              ['Instituto Terra', 'MG', 'Aimorés', 'ONG Ambiental', 'Fundado por Lélia e Sebastião Salgado, dedicado à recuperação da Mata Atlântica e educação ecológica.', 'https://www.institutoterra.org', 350],
              ['Ecovila El Nagual', 'RJ', 'Santo Aleixo', 'Ecovila', 'Espaço de vivência ecológica, reflorestamento e educação de permacultura na Serra dos Órgãos.', 'https://elnagual.org', 28],
              ['Revolução dos Baldinhos', 'SC', 'Florianópolis', 'Coleta Seletiva', 'Iniciativa comunitária de gestão de resíduos orgânicos e compostagem urbana de forma sustentável.', 'http://www.revolucaodosbaldinhos.org', 85],
              ['Ecovila Piracanga', 'BA', 'Maraú', 'Ecovila', 'Centro de educação e vivência sustentável, voltado ao autoconhecimento e tecnologias ecológicas.', 'https://piracanga.com', 150],
              ['Horta Comunitária do Leme', 'RJ', 'Rio de Janeiro', 'Horta Comunitária', 'Horta comunitária focada em agricultura orgânica urbana e integração dos moradores da favela.', 'https://instagram.com/hortadoleme', 65],
              ['Coomcat', 'RS', 'Santa Cruz do Sul', 'Coleta Seletiva', 'Cooperativa de catadores e recicladores focada em lixo zero e economia solidária sustentável.', 'https://coomcat.com.br', 92]
            ];

            for (const item of seedData) {
              stmt.run(item);
            }
            stmt.finalize();
            console.log('🌱 Dados iniciais de comunidades inseridos com sucesso!');
          }
        });
      }
    });

    db.run(`
      CREATE TABLE IF NOT EXISTS comunidade_membros (
        comunidade_id INTEGER NOT NULL,
        usuario_id INTEGER NOT NULL,
        PRIMARY KEY (comunidade_id, usuario_id),
        FOREIGN KEY (comunidade_id) REFERENCES comunidades (id) ON DELETE CASCADE,
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
      )
    `, (err) => {
      if (err) console.error('Erro ao criar tabela de comunidade_membros:', err.message);
    });
  });
}

db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='comunidades'", [], (err, row) => {
  if (!err && row) {
    db.all("PRAGMA foreign_key_list(comunidades)", [], (fkErr, fkRows) => {
      if (!fkErr && fkRows.length === 0) {
        console.log("⚠️ Detectada tabela 'comunidades' sem chaves estrangeiras. Recriando tabela para migração...");
        db.serialize(() => {
          db.run("DROP TABLE IF EXISTS comunidade_membros");
          db.run("DROP TABLE IF EXISTS comunidades", (dropErr) => {
            if (!dropErr) {
              inicializarTabelas();
            }
          });
        });
      } else {
        inicializarTabelas();
      }
    });
  } else {
    inicializarTabelas();
  }
});

module.exports = db;