# Plano: Disparo de Notificações Segmentado (Individual vs Global)

Implementar a capacidade de escolher entre enviar uma notificação para todos os usuários ou para um usuário específico, incluindo um seletor de usuários no painel de disparo.

## Mudanças propostas

### Lógica de Dados e Filtro
- **Segmentação**: Adicionar campo `audience` ("all" ou "individual") e `targetUserId` ao objeto de criação da notificação.
- **Seletor de Usuário**: Integrar uma busca na coleção `users` para permitir que o administrador selecione o destinatário individual.

### Interface de Disparo
- **Radio Group ou Tabs**: Alternador entre "Todos os Usuários" e "Usuário Específico".
- **Combobox/Select de Busca**: Seção que aparece apenas quando "Usuário Específico" for selecionado, exibindo Nome e E-mail dos usuários.

### Detalhes Técnicos
- Atualizar `src/routes/notificacoes.tsx`:
  - Adicionar estados `audience` e `selectedUserId`.
  - Buscar lista de usuários usando `useCollection<UserDoc>("users")`.
  - Modificar a função `save` para incluir o destinatário correto.
  - Exibir o destinatário no histórico de disparos (ex: "Para: João Silva" vs "Para: Todos").

## Checklist de Implementação
- [ ] Adicionar `audience: "all" | "individual"` e `targetUserId?: string` ao `NotificationDoc` no arquivo de tipos.
- [ ] Implementar seletor visual de audiência na `NotificationsPage`.
- [ ] Criar campo de busca/seleção de usuários (Filtrável).
- [ ] Atualizar o histórico para mostrar ícones diferentes para envios individuais.
- [ ] Garantir que o `sentBy` continue sendo registrado.
