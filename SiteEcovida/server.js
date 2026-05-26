require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const db = require('./database');
const { enviarEmailRecuperacao } = require('./emailService');

const app = express();
const PORT = 3001;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: 'ecovida-login-seguro',
    resave: false,
    saveUninitialized: false,
  })
);

app.use((req, res, next) => {
  res.locals.usuario = req.session.usuario || null;
  next();
});

app.get('/', (req, res) => {
  res.render('index', {
    title: 'EcoVida',
    erroLogin: null,
    sucessoLogin: req.query.login === 'ok' ? 'Login realizado com sucesso!' : null,
  });
});

app.get('/login', (req, res) => {
  res.render('login', {
    title: 'Login',
    erroLogin: null,
    sucessoLogin: null,
  });
});

app.post('/login', (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).render('login', {
      title: 'Login',
      erroLogin: 'Por favor, preencha o e-mail e a senha.',
      sucessoLogin: null,
    });
  }

  db.get(
    `SELECT * FROM usuarios WHERE email = ?`,
    [email],
    async (err, usuario) => {
      if (err) {
        console.error('Erro no login:', err);
        return res.status(500).send('Erro interno no servidor ao tentar realizar login.');
      }

      if (!usuario) {
        return res.status(401).render('login', {
          title: 'Login',
          erroLogin: 'E-mail ou senha inválidos.',
          sucessoLogin: null,
        });
      }

      try {
        const match = await bcrypt.compare(senha, usuario.senha);
        if (!match) {
          return res.status(401).render('login', {
            title: 'Login',
            erroLogin: 'E-mail ou senha inválidos.',
            sucessoLogin: null,
          });
        }

        req.session.usuario = {
          id: usuario.id,
          nome: usuario.nome,
          email: usuario.email,
        };

        res.redirect('/?login=ok');
      } catch (compareErr) {
        console.error('Erro ao verificar senha:', compareErr);
        res.status(500).send('Erro interno no servidor ao verificar credenciais.');
      }
    }
  );
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

app.get('/cadastro', (req, res) => {
  res.render('cadastro', {
    title: 'Cadastro',
    erroCadastro: null,
    sucessoCadastro: null,
    dadosForm: {
      nome: '',
      email: ''
    }
  });
});

app.post('/cadastro', async (req, res) => {
  const { nome, email, senha } = req.body;

  if (!nome || !email || !senha) {
    return res.status(400).render('cadastro', {
      title: 'Cadastro',
      erroCadastro: 'Por favor, preencha todos os campos.',
      sucessoCadastro: null,
      dadosForm: {
        nome: nome || '',
        email: email || ''
      }
    });
  }

  if (senha.length < 6) {
    return res.status(400).render('cadastro', {
      title: 'Cadastro',
      erroCadastro: 'A senha deve ter pelo menos 6 caracteres.',
      sucessoCadastro: null,
      dadosForm: { nome, email }
    });
  }

  db.get(`SELECT * FROM usuarios WHERE email = ?`, [email], async (err, usuarioExistente) => {
    if (err) {
      console.error('Erro ao verificar usuário existente:', err);
      return res.status(500).send('Erro interno ao verificar usuário.');
    }

    if (usuarioExistente) {
      return res.status(400).render('cadastro', {
        title: 'Cadastro',
        erroCadastro: 'Já existe um usuário cadastrado com esse e-mail.',
        sucessoCadastro: null,
        dadosForm: { nome, email }
      });
    }

    try {
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(senha, saltRounds);

      db.run(
        `INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)`,
        [nome, email, hashedPassword],
        function (insertErr) {
          if (insertErr) {
            console.error('Erro ao inserir usuário:', insertErr);
            return res.status(500).send('Erro interno ao cadastrar usuário.');
          }

          res.render('cadastro', {
            title: 'Cadastro',
            erroCadastro: null,
            sucessoCadastro: 'Cadastro realizado com sucesso! Agora você já pode fazer login.',
            dadosForm: {
              nome: '',
              email: ''
            }
          });
        }
      );
    } catch (hashErr) {
      console.error('Erro ao gerar hash da senha:', hashErr);
      res.status(500).send('Erro interno no servidor ao cadastrar.');
    }
  });
});

app.get('/recuperar', (req, res) => {
  res.render('recuperar', {
    title: 'Recuperar Senha',
    mensagemErro: null,
    mensagemSucesso: null
  });
});

app.post('/recuperar', (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).render('recuperar', {
      title: 'Recuperar Senha',
      mensagemErro: 'Por favor, insira um e-mail válido.',
      mensagemSucesso: null
    });
  }

  db.get(`SELECT * FROM usuarios WHERE email = ?`, [email], async (err, usuario) => {
    if (err) {
      console.error('Erro ao buscar usuário para recuperação:', err);
      return res.status(500).render('recuperar', {
        title: 'Recuperar Senha',
        mensagemErro: 'Erro interno ao processar sua solicitação.',
        mensagemSucesso: null
      });
    }

    if (!usuario) {
      return res.status(400).render('recuperar', {
        title: 'Recuperar Senha',
        mensagemErro: 'Não existe nenhuma conta cadastrada com este e-mail.',
        mensagemSucesso: null
      });
    }

    try {
      const token = crypto.randomBytes(32).toString('hex');
      const expiracao = new Date(Date.now() + 3600000).toISOString();

      db.run(
        `UPDATE usuarios SET reset_token = ?, reset_token_expiracao = ? WHERE id = ?`,
        [token, expiracao, usuario.id],
        async (updateErr) => {
          if (updateErr) {
            console.error('Erro ao salvar token de recuperação:', updateErr);
            return res.status(500).render('recuperar', {
              title: 'Recuperar Senha',
              mensagemErro: 'Erro interno ao gerar o token de recuperação.',
              mensagemSucesso: null
            });
          }

          const protocol = req.protocol;
          const host = req.get('host');
          const linkRecuperacao = `${protocol}://${host}/nova-senha?token=${token}`;
          
          try {
            const envio = await enviarEmailRecuperacao(email, linkRecuperacao);
            let feedbackMsg = 'As instruções de recuperação foram enviadas para o seu e-mail!';
            
            if (envio.previewUrl) {
              feedbackMsg += ` (Acesse o link de visualização gerado no console: ${envio.previewUrl})`;
            }

            res.render('recuperar', {
              title: 'Recuperar Senha',
              mensagemErro: null,
              mensagemSucesso: feedbackMsg
            });
          } catch (mailErr) {
            console.error('Erro ao enviar e-mail:', mailErr);
            res.status(500).render('recuperar', {
              title: 'Recuperar Senha',
              mensagemErro: 'Falha ao enviar o e-mail de recuperação.',
              mensagemSucesso: null
            });
          }
        }
      );
    } catch (tokenErr) {
      console.error('Erro ao gerar token:', tokenErr);
      res.status(500).send('Erro interno no servidor.');
    }
  });
});

app.get('/nova-senha', (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.render('recuperar', {
      title: 'Recuperar Senha',
      mensagemErro: 'Token de recuperação inválido ou ausente.',
      mensagemSucesso: null
    });
  }

  const agora = new Date().toISOString();
  db.get(
    `SELECT * FROM usuarios WHERE reset_token = ? AND reset_token_expiracao > ?`,
    [token, agora],
    (err, usuario) => {
      if (err) {
        console.error('Erro ao buscar token:', err);
        return res.status(500).send('Erro interno do servidor.');
      }

      if (!usuario) {
        return res.render('recuperar', {
          title: 'Recuperar Senha',
          mensagemErro: 'O link de recuperação expirou ou é inválido. Por favor, solicite um novo.',
          mensagemSucesso: null
        });
      }

      res.render('nova-senha', {
        title: 'Redefinir Senha',
        token: token,
        mensagemErro: null,
        mensagemSucesso: null
      });
    }
  );
});

app.post('/nova-senha', async (req, res) => {
  const { token, senha } = req.body;

  if (!token || !senha) {
    return res.status(400).render('recuperar', {
      title: 'Recuperar Senha',
      mensagemErro: 'Dados inválidos para redefinição de senha.',
      mensagemSucesso: null
    });
  }

  if (senha.length < 6) {
    return res.render('nova-senha', {
      title: 'Redefinir Senha',
      token: token,
      mensagemErro: 'A nova senha deve ter pelo menos 6 caracteres.',
      mensagemSucesso: null
    });
  }

  const agora = new Date().toISOString();
  db.get(
    `SELECT * FROM usuarios WHERE reset_token = ? AND reset_token_expiracao > ?`,
    [token, agora],
    async (err, usuario) => {
      if (err) {
        console.error('Erro ao buscar token no reset:', err);
        return res.status(500).send('Erro interno no servidor.');
      }

      if (!usuario) {
        return res.render('recuperar', {
          title: 'Recuperar Senha',
          mensagemErro: 'Token expirado ou inválido. Solicite um novo link.',
          mensagemSucesso: null
        });
      }

      try {
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(senha, saltRounds);

        db.run(
          `UPDATE usuarios SET senha = ?, reset_token = NULL, reset_token_expiracao = NULL WHERE id = ?`,
          [hashedPassword, usuario.id],
          (updateErr) => {
            if (updateErr) {
              console.error('Erro ao atualizar senha no banco:', updateErr);
              return res.status(500).send('Erro interno ao salvar nova senha.');
            }

            res.render('login', {
              title: 'Login',
              erroLogin: null,
              sucessoLogin: 'Sua senha foi redefinida com sucesso! Você já pode fazer login com a nova senha.'
            });
          }
        );
      } catch (hashErr) {
        console.error('Erro ao gerar hash da nova senha:', hashErr);
        res.status(500).send('Erro interno no servidor.');
      }
    }
  );
});

app.get('/sobre', (req, res) => {
  res.render('sobre', { title: 'Sobre' });
});

app.get('/dicas', (req, res) => {
  res.render('dicas', { title: 'Dicas' });
});

app.get('/noticias', (req, res) => {
  res.render('noticias', { title: 'Notícias' });
});

app.get('/contato', (req, res) => {
  res.render('contato', {
    title: 'Contato',
    mensagemSucesso: req.query.enviado === 'ok' ? 'Mensagem enviada com sucesso!' : null,
    mensagemErro: null,
    dadosForm: {
      nome: '',
      email: '',
      mensagem: ''
    }
  });
});

app.post('/contato', (req, res) => {
  let { nome, email, mensagem, anonimo } = req.body;

  if (anonimo === 'on') {
    nome = 'Anônimo';
    email = 'anonimo@ecovida.com';
  }

  if (!nome || !email || !mensagem) {
    return res.status(400).render('contato', {
      title: 'Contato',
      mensagemSucesso: null,
      mensagemErro: 'Preencha todos os campos ou escolha enviar anonimamente.',
      dadosForm: {
        nome: nome || '',
        email: email || '',
        mensagem: mensagem || ''
      },
      usuario: req.session.usuario 
    });
  }

  db.run(
    `INSERT INTO mensagens (nome, email, mensagem, data_envio) VALUES (?, ?, ?, ?)`,
    [nome, email, mensagem, new Date().toISOString()],
    function (err) {
      if (err) {
        console.log(err);
        return res.status(500).send('Erro ao salvar mensagem.');
      }

      res.redirect('/contato?enviado=ok');
    }
  );
});

app.get('/perfil', (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');
  res.render('perfil', {
    title: 'Meu Perfil',
    mensagemSucesso: req.query.sucesso || null,
    mensagemErro: req.query.erro || null,
    editMode: req.query.edit === 'true'
  });
});

app.post('/perfil', (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');

  const { nome, email } = req.body;
  const usuarioId = req.session.usuario.id;

  if (!nome || !email) {
    return res.redirect('/perfil?edit=true&erro=' + encodeURIComponent('Por favor, preencha o nome e o e-mail.'));
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.redirect('/perfil?edit=true&erro=' + encodeURIComponent('Por favor, insira um e-mail válido.'));
  }

  db.get(`SELECT * FROM usuarios WHERE email = ? AND id != ?`, [email, usuarioId], (err, row) => {
    if (err) {
      console.error('Erro ao verificar e-mail nas configurações:', err);
      return res.redirect('/perfil?edit=true&erro=' + encodeURIComponent('Erro interno no servidor ao verificar e-mail.'));
    }

    if (row) {
      return res.redirect('/perfil?edit=true&erro=' + encodeURIComponent('Este e-mail já está sendo utilizado por outra conta.'));
    }

    db.run(
      `UPDATE usuarios SET nome = ?, email = ? WHERE id = ?`,
      [nome, email, usuarioId],
      function (updateErr) {
        if (updateErr) {
          console.error('Erro ao atualizar usuário:', updateErr);
          return res.redirect('/perfil?edit=true&erro=' + encodeURIComponent('Erro ao atualizar as informações no banco de dados.'));
        }

        req.session.usuario.nome = nome;
        req.session.usuario.email = email;

        res.redirect('/perfil?sucesso=' + encodeURIComponent('Perfil atualizado com sucesso!'));
      }
    );
  });
});

app.get('/configuracoes', (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');
  res.redirect('/perfil?edit=true');
});

app.get('/comunidade', (req, res) => {
  if (!req.session.usuario) {
    return res.redirect('/login?erro=' + encodeURIComponent('Você precisa fazer login para acessar a Comunidade.'));
  }

  const usuarioId = req.session.usuario.id;

  db.all(`
    SELECT 
      c.id, 
      c.nome, 
      c.estado, 
      c.cidade, 
      c.categoria, 
      c.descricao, 
      c.contato, 
      c.membros_ativos,
      c.criador_id,
      (SELECT COUNT(*) FROM comunidade_membros WHERE comunidade_id = c.id) as membros_novos_count,
      (SELECT COUNT(*) FROM comunidade_membros WHERE comunidade_id = c.id AND usuario_id = ?) as usuario_membro
    FROM comunidades c
    ORDER BY c.nome ASC
  `, [usuarioId], (err, comunidades) => {
    if (err) {
      console.error('Erro ao buscar comunidades:', err);
      return res.status(500).send('Erro interno do servidor ao carregar a comunidade.');
    }

    res.render('comunidade', {
      title: 'Comunidade',
      comunidades: comunidades,
      mensagemSucesso: req.query.sucesso || null,
      mensagemErro: req.query.erro || null
    });
  });
});

app.post('/comunidade/cadastrar', (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');

  const { nome, estado, cidade, categoria, descricao, contato } = req.body;
  const usuarioId = req.session.usuario.id;

  if (!nome || !estado || !cidade || !categoria || !descricao || !contato) {
    return res.redirect('/comunidade?erro=' + encodeURIComponent('Por favor, preencha todos os campos do cadastro.'));
  }

  const uf = estado.trim().toUpperCase();
  if (uf.length !== 2) {
    return res.redirect('/comunidade?erro=' + encodeURIComponent('O estado deve ser a sigla com duas letras (ex: SP).'));
  }

  let linkContato = contato.trim();
  if (!linkContato.startsWith('http://') && !linkContato.startsWith('https://')) {
    linkContato = 'https://' + linkContato;
  }

  db.run(
    `INSERT INTO comunidades (nome, estado, cidade, categoria, descricao, contato, membros_ativos, criador_id) 
     VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
    [nome.trim(), uf, cidade.trim(), categoria.trim(), descricao.trim(), linkContato, usuarioId],
    function (err) {
      if (err) {
        console.error('Erro ao cadastrar comunidade:', err);
        return res.redirect('/comunidade?erro=' + encodeURIComponent('Erro ao salvar nova comunidade no banco de dados.'));
      }
      res.redirect('/comunidade?sucesso=' + encodeURIComponent('Comunidade sustentável cadastrada com sucesso!'));
    }
  );
});

app.post('/comunidade/editar/:id', (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');

  const comunidadeId = req.params.id;
  const usuarioId = req.session.usuario.id;
  const { nome, estado, cidade, categoria, descricao, contato } = req.body;

  if (!nome || !estado || !cidade || !categoria || !descricao || !contato) {
    return res.redirect('/comunidade?erro=' + encodeURIComponent('Por favor, preencha todos os campos da edição.'));
  }

  const uf = estado.trim().toUpperCase();
  if (uf.length !== 2) {
    return res.redirect('/comunidade?erro=' + encodeURIComponent('O estado deve ser a sigla com duas letras (ex: SP).'));
  }

  let linkContato = contato.trim();
  if (!linkContato.startsWith('http://') && !linkContato.startsWith('https://')) {
    linkContato = 'https://' + linkContato;
  }

  db.get(
    `SELECT criador_id FROM comunidades WHERE id = ?`,
    [comunidadeId],
    (err, row) => {
      if (err) {
        console.error('Erro ao buscar comunidade para edição:', err);
        return res.redirect('/comunidade?erro=' + encodeURIComponent('Erro ao processar edição de comunidade.'));
      }

      if (!row) {
        return res.redirect('/comunidade?erro=' + encodeURIComponent('Comunidade não encontrada.'));
      }

      if (row.criador_id !== usuarioId) {
        return res.redirect('/comunidade?erro=' + encodeURIComponent('Você não tem permissão para editar esta comunidade.'));
      }

      db.run(
        `UPDATE comunidades SET nome = ?, estado = ?, cidade = ?, categoria = ?, descricao = ?, contato = ? WHERE id = ?`,
        [nome.trim(), uf, cidade.trim(), categoria.trim(), descricao.trim(), linkContato, comunidadeId],
        function (updateErr) {
          if (updateErr) {
            console.error('Erro ao atualizar comunidade:', updateErr);
            return res.redirect('/comunidade?erro=' + encodeURIComponent('Erro ao salvar as edições no banco de dados.'));
          }

          res.redirect('/comunidade?sucesso=' + encodeURIComponent('Comunidade atualizada com sucesso!') + '#comunidade-' + comunidadeId);
        }
      );
    }
  );
});

app.post('/comunidade/excluir/:id', (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');

  const comunidadeId = req.params.id;
  const usuarioId = req.session.usuario.id;

  db.get(
    `SELECT criador_id FROM comunidades WHERE id = ?`,
    [comunidadeId],
    (err, row) => {
      if (err) {
        console.error('Erro ao buscar comunidade para exclusão:', err);
        return res.redirect('/comunidade?erro=' + encodeURIComponent('Erro ao processar exclusão de comunidade.'));
      }

      if (!row) {
        return res.redirect('/comunidade?erro=' + encodeURIComponent('Comunidade não encontrada.'));
      }

      if (row.criador_id !== usuarioId) {
        return res.redirect('/comunidade?erro=' + encodeURIComponent('Você não tem permissão para excluir esta comunidade.'));
      }

      db.run(
        `DELETE FROM comunidades WHERE id = ?`,
        [comunidadeId],
        function (deleteErr) {
          if (deleteErr) {
            console.error('Erro ao excluir comunidade:', deleteErr);
            return res.redirect('/comunidade?erro=' + encodeURIComponent('Erro ao excluir a comunidade no banco de dados.'));
          }

          res.redirect('/comunidade?sucesso=' + encodeURIComponent('Comunidade excluída com sucesso!'));
        }
      );
    }
  );
});

app.post('/comunidade/entrar/:id', (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');

  const comunidadeId = req.params.id;
  const usuarioId = req.session.usuario.id;

  db.get(
    `SELECT * FROM comunidade_membros WHERE comunidade_id = ? AND usuario_id = ?`,
    [comunidadeId, usuarioId],
    (err, row) => {
      if (err) {
        console.error('Erro ao verificar filiação à comunidade:', err);
        return res.redirect('/comunidade?erro=' + encodeURIComponent('Erro ao processar filiação.'));
      }

      if (row) {
        db.run(
          `DELETE FROM comunidade_membros WHERE comunidade_id = ? AND usuario_id = ?`,
          [comunidadeId, usuarioId],
          function (deleteErr) {
            if (deleteErr) {
              console.error('Erro ao sair da comunidade:', deleteErr);
              return res.redirect('/comunidade?erro=' + encodeURIComponent('Erro ao sair da comunidade.'));
            }
            res.redirect('/comunidade#comunidade-' + comunidadeId);
          }
        );
      } else {
        db.run(
          `INSERT INTO comunidade_membros (comunidade_id, usuario_id) VALUES (?, ?)`,
          [comunidadeId, usuarioId],
          function (insertErr) {
            if (insertErr) {
              console.error('Erro ao entrar na comunidade:', insertErr);
              return res.redirect('/comunidade?erro=' + encodeURIComponent('Erro ao entrar na comunidade.'));
            }
            res.redirect('/comunidade#comunidade-' + comunidadeId);
          }
        );
      }
    }
  );
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});