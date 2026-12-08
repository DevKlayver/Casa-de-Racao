module.exports = function documentarAcesso(spec) {
  spec.components.securitySchemes = {
    sessao: { type: 'apiKey', in: 'cookie', name: 'celeiro_sid' },
    sessaoDemo: { type: 'apiKey', in: 'cookie', name: 'celeiro_demo_sid' },
  };
  spec.security = [{ sessao: [] }, { sessaoDemo: [] }];
  const falha = description => ({ description, content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } });
  for (const operacoes of Object.values(spec.paths))
    for (const op of Object.values(operacoes)) op.responses[401] = falha('Sessão ausente ou expirada');
  spec.paths['/auth/login'] = { post: { tags: ['acesso'], summary: 'Iniciar sessão administrativa',
    security: [], requestBody: { required: true, content: { 'application/json': { schema: {
      type: 'object', required: ['usuario','senha'], properties: { usuario: { type: 'string', example: 'admin' }, senha: { type: 'string', format: 'password' } },
    } } } }, responses: { 200: { description: 'Sessão iniciada via Set-Cookie', content: { 'application/json': { example: { usuario: 'admin' } } } },
      400: falha('Dados inválidos'), 401: falha('Credenciais inválidas'), 415: falha('Envie JSON'), 429: falha('Limite de tentativas atingido') } } };
  spec.paths['/auth/logout'] = { post: { tags: ['acesso'], summary: 'Encerrar sessão', responses: {
    204: { description: 'Sessão encerrada' }, 401: falha('Sessão ausente ou expirada') } } };
};
