const nodemailer = require('nodemailer');

async function enviarEmailRecuperacao(destinatario, linkRecuperacao) {
  let transporter;

  const useSmtp = process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS;

  if (useSmtp) {
    console.log('📬 Configurando transportador SMTP com credenciais do .env...');
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10),
      secure: parseInt(process.env.SMTP_PORT, 10) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  } else {
    console.log('ℹ️ SMTP não configurado no .env. Gerando conta temporária no Ethereal Email para testes...');
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });
    } catch (err) {
      console.error('❌ Erro ao criar conta de testes do Ethereal:', err);
      throw err;
    }
  }

  const de = process.env.SMTP_FROM || '"EcoVida" <recuperacao@ecovida.com>';

  const mailOptions = {
    from: de,
    to: destinatario,
    subject: 'Recuperação de Senha - EcoVida',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px; background-color: #f9f9f9;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="color: #2e7d32; margin: 0;">EcoVida</h1>
          <p style="color: #666; font-size: 14px; margin-top: 5px;">Sua comunidade sustentável</p>
        </div>
        
        <h2 style="color: #333;">Olá!</h2>
        <p style="color: #555; line-height: 1.6;">
          Você está recebendo este e-mail porque solicitou a redefinição de senha para a sua conta no site <strong>EcoVida</strong>.
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${linkRecuperacao}" style="background-color: #2e7d32; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
            Redefinir Minha Senha
          </a>
        </div>
        
        <p style="color: #555; line-height: 1.6;">
          Este link expira em <strong>1 hora</strong>. Se você não solicitou essa alteração, por favor ignore este e-mail e sua senha continuará a mesma.
        </p>
        
        <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
        
        <p style="color: #999; font-size: 12px; line-height: 1.4; text-align: center;">
          Se estiver tendo problemas ao clicar no botão, copie e cole a URL abaixo no seu navegador:<br>
          <a href="${linkRecuperacao}" style="color: #2e7d32; word-break: break-all;">${linkRecuperacao}</a>
        </p>
      </div>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ E-mail enviado com sucesso para ${destinatario}! MessageID: ${info.messageId}`);
    
    if (!useSmtp) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      console.log('\n================================================================');
      console.log('📬 E-MAIL ENVIADO COM SUCESSO! (MODO DE TESTE)');
      console.log(`Para: ${destinatario}`);
      console.log(`Visualize o e-mail que acabou de ser enviado clicando no link abaixo:`);
      console.log(`🔗 Link de Visualização: ${previewUrl}`);
      console.log('================================================================\n');
      return { success: true, previewUrl };
    }

    return { success: true };
  } catch (err) {
    console.error('❌ Erro ao enviar e-mail:', err);
    throw err;
  }
}

module.exports = { enviarEmailRecuperacao };
