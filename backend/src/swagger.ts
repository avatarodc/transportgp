/**
 * Spécification OpenAPI 3.0 — TransportGP API
 * Servie sur GET /api/docs (swagger-ui-express)
 */
export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title:       'TransportGP API',
    version:     '1.0.0',
    description: 'API de mise en relation entre clients et transporteurs au Sénégal.',
    contact: { name: 'ISI M1 GL 2025-2026' },
  },
  servers: [
    { url: '/api', description: 'Serveur courant' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id:        { type: 'integer' },
          name:      { type: 'string' },
          email:     { type: 'string', format: 'email' },
          phone:     { type: 'string', nullable: true },
          role:      { type: 'string', enum: ['client', 'transporter', 'admin'] },
          active:    { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          token:        { type: 'string', description: 'JWT access token (15 min)' },
          refreshToken: { type: 'string', description: 'Refresh token (30 jours)' },
          user:         { $ref: '#/components/schemas/User' },
        },
      },
      Transporter: {
        type: 'object',
        properties: {
          id:            { type: 'integer' },
          name:          { type: 'string' },
          logo:          { type: 'string' },
          description:   { type: 'string', nullable: true },
          rating:        { type: 'number' },
          review_count:  { type: 'integer' },
          price_per_kg:  { type: 'integer' },
          base_price:    { type: 'integer' },
          delivery_time: { type: 'string' },
          phone:         { type: 'string', nullable: true },
          email:         { type: 'string', nullable: true },
          available:     { type: 'boolean' },
          max_weight:    { type: 'integer' },
          vehicle_types: { type: 'array', items: { type: 'string' } },
          destinations:  { type: 'array', items: { type: 'string' } },
        },
      },
      Order: {
        type: 'object',
        properties: {
          id:               { type: 'string' },
          transporter_name: { type: 'string' },
          origin:           { type: 'string' },
          destination:      { type: 'string' },
          weight:           { type: 'number' },
          total_price:      { type: 'integer' },
          status: {
            type: 'string',
            enum: ['pending','confirmed','picked_up','in_transit','out_for_delivery','delivered','cancelled'],
          },
          created_at:       { type: 'string', format: 'date-time' },
          tracking_history: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                status: { type: 'string' },
                note:   { type: 'string', nullable: true },
                date:   { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
      Appointment: {
        type: 'object',
        properties: {
          id:      { type: 'string' },
          type:    { type: 'string', enum: ['pickup', 'delivery'] },
          date:    { type: 'string' },
          time:    { type: 'string' },
          address: { type: 'string' },
          status:  { type: 'string', enum: ['scheduled', 'completed', 'cancelled'] },
        },
      },
      Destination: {
        type: 'object',
        properties: {
          id:     { type: 'integer' },
          name:   { type: 'string' },
          region: { type: 'string', nullable: true },
          active: { type: 'boolean' },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          total:      { type: 'integer' },
          page:       { type: 'integer' },
          limit:      { type: 'integer' },
          totalPages: { type: 'integer' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error:   { type: 'string' },
          code:    { type: 'string' },
          details: { type: 'array', items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } } },
        },
      },
    },
  },
  paths: {
    // ── Auth ─────────────────────────────────────────────────────────────────
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Créer un compte',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: {
            type: 'object', required: ['name','email','password'],
            properties: {
              name:     { type: 'string', minLength: 2 },
              email:    { type: 'string', format: 'email' },
              password: { type: 'string', minLength: 6 },
              phone:    { type: 'string' },
              role:     { type: 'string', enum: ['client','transporter'], default: 'client' },
            },
          }}},
        },
        responses: {
          201: { description: 'Compte créé', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
          400: { description: 'Données invalides', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          409: { description: 'Email déjà utilisé' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Connexion',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: {
            type: 'object', required: ['email','password'],
            properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } },
          }}},
        },
        responses: {
          200: { description: 'Connexion réussie', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
          401: { description: 'Identifiants invalides' },
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Renouveler l\'access token',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: {
            type: 'object', required: ['refreshToken'],
            properties: { refreshToken: { type: 'string' } },
          }}},
        },
        responses: {
          200: { description: 'Nouveaux tokens', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
          401: { description: 'Refresh token invalide ou expiré' },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Déconnexion (révoque le refresh token)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: {
            type: 'object', required: ['refreshToken'],
            properties: { refreshToken: { type: 'string' } },
          }}},
        },
        responses: { 200: { description: 'Déconnexion réussie' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Profil de l\'utilisateur connecté',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Profil', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
          401: { description: 'Non authentifié' },
        },
      },
    },
    '/auth/profile': {
      patch: {
        tags: ['Auth'],
        summary: 'Modifier le profil',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: {
            type: 'object',
            properties: { name: { type: 'string' }, phone: { type: 'string', nullable: true } },
          }}},
        },
        responses: { 200: { description: 'Profil mis à jour', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } } },
      },
    },
    // ── Transporteurs ─────────────────────────────────────────────────────────
    '/transporters': {
      get: {
        tags: ['Transporteurs'],
        summary: 'Liste des transporteurs',
        parameters: [
          { name: 'destination',    in: 'query', schema: { type: 'string' } },
          { name: 'max_price',      in: 'query', schema: { type: 'integer' } },
          { name: 'available_only', in: 'query', schema: { type: 'boolean' } },
          { name: 'sort_by',        in: 'query', schema: { type: 'string', enum: ['rating','price_asc','price_desc','delivery'] } },
        ],
        responses: { 200: { description: 'Liste', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Transporter' } } } } } },
      },
    },
    '/transporters/{id}': {
      get: {
        tags: ['Transporteurs'],
        summary: 'Détail d\'un transporteur',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Transporteur', content: { 'application/json': { schema: { $ref: '#/components/schemas/Transporter' } } } },
          404: { description: 'Introuvable' },
        },
      },
    },
    // ── Commandes ─────────────────────────────────────────────────────────────
    '/orders': {
      get: {
        tags: ['Commandes'],
        summary: 'Mes commandes (paginé)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page',  in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: { 200: { description: 'Liste paginée', content: { 'application/json': { schema: {
          type: 'object',
          properties: { data: { type: 'array', items: { $ref: '#/components/schemas/Order' } }, meta: { $ref: '#/components/schemas/Pagination' } },
        } } } } },
      },
      post: {
        tags: ['Commandes'],
        summary: 'Créer une commande',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: {
            type: 'object', required: ['transporter_id','origin','destination','weight'],
            properties: {
              transporter_id: { type: 'integer' },
              origin:         { type: 'string' },
              destination:    { type: 'string' },
              description:    { type: 'string' },
              weight:         { type: 'number', minimum: 0.1 },
            },
          }}},
        },
        responses: { 201: { description: 'Commande créée', content: { 'application/json': { schema: { $ref: '#/components/schemas/Order' } } } } },
      },
    },
    '/orders/{id}': {
      get: {
        tags: ['Commandes'],
        summary: 'Détail + suivi d\'une commande',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Commande avec historique', content: { 'application/json': { schema: { $ref: '#/components/schemas/Order' } } } } },
      },
    },
    '/orders/{id}/status': {
      patch: {
        tags: ['Commandes'],
        summary: 'Changer le statut d\'une commande',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: {
            type: 'object', required: ['status'],
            properties: {
              status: { type: 'string', enum: ['pending','confirmed','picked_up','in_transit','out_for_delivery','delivered','cancelled'] },
              note:   { type: 'string' },
            },
          }}},
        },
        responses: { 200: { description: 'Commande mise à jour' } },
      },
    },
    // ── Rendez-vous ───────────────────────────────────────────────────────────
    '/appointments': {
      get: {
        tags: ['Rendez-vous'],
        summary: 'Mes rendez-vous (paginé)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page',  in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: { 200: { description: 'Liste paginée' } },
      },
      post: {
        tags: ['Rendez-vous'],
        summary: 'Créer un rendez-vous',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: {
            type: 'object', required: ['order_id','type','date','time','address'],
            properties: {
              order_id: { type: 'string' },
              type:     { type: 'string', enum: ['pickup','delivery'] },
              date:     { type: 'string', format: 'date' },
              time:     { type: 'string', example: '09:00' },
              address:  { type: 'string' },
              note:     { type: 'string' },
            },
          }}},
        },
        responses: { 201: { description: 'Rendez-vous créé' } },
      },
    },
    // ── Destinations ──────────────────────────────────────────────────────────
    '/destinations': {
      get:  { tags: ['Destinations'], summary: 'Liste des destinations actives', responses: { 200: { description: 'Liste' } } },
      post: {
        tags: ['Destinations'], summary: 'Ajouter une destination', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: {
          type: 'object', required: ['name'],
          properties: { name: { type: 'string' }, region: { type: 'string' } },
        }}}},
        responses: { 201: { description: 'Destination créée' } },
      },
    },
    // ── Admin ─────────────────────────────────────────────────────────────────
    '/admin/stats': {
      get: {
        tags: ['Admin'],
        summary: 'Statistiques globales',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Stats', content: { 'application/json': { schema: {
          type: 'object',
          properties: {
            totalUsers:        { type: 'integer' },
            totalOrders:       { type: 'integer' },
            totalTransporters: { type: 'integer' },
            totalDestinations: { type: 'integer' },
            totalRevenue:      { type: 'integer' },
            ordersByStatus:    { type: 'object' },
          },
        } } } } },
      },
    },
    '/admin/users': {
      get: { tags: ['Admin'], summary: 'Liste des utilisateurs', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Liste paginée' } } },
    },
    '/admin/users/{id}/role': {
      patch: {
        tags: ['Admin'], summary: 'Changer le rôle d\'un utilisateur', security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: { required: true, content: { 'application/json': { schema: {
          type: 'object', required: ['role'],
          properties: { role: { type: 'string', enum: ['client','transporter','admin'] } },
        }}}},
        responses: { 200: { description: 'Rôle mis à jour' } },
      },
    },
    '/admin/users/{id}/active': {
      patch: {
        tags: ['Admin'], summary: 'Activer / désactiver un utilisateur', security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: { required: true, content: { 'application/json': { schema: {
          type: 'object', required: ['active'],
          properties: { active: { type: 'boolean' } },
        }}}},
        responses: { 200: { description: 'Statut mis à jour' } },
      },
    },
    '/admin/orders': {
      get: { tags: ['Admin'], summary: 'Toutes les commandes', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Liste paginée' } } },
    },
    '/admin/transporters': {
      get:  { tags: ['Admin'], summary: 'Liste des transporteurs (admin)', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Liste' } } },
      post: { tags: ['Admin'], summary: 'Créer un transporteur', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Créé' } } },
    },
    '/admin/transporters/{id}': {
      patch:  { tags: ['Admin'], summary: 'Modifier un transporteur', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Mis à jour' } } },
      delete: { tags: ['Admin'], summary: 'Supprimer un transporteur', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Supprimé' } } },
    },
    '/health': {
      get: { tags: ['Système'], summary: 'Health check', responses: { 200: { description: 'OK' }, 503: { description: 'Base de données indisponible' } } },
    },
  },
  tags: [
    { name: 'Auth',         description: 'Authentification et gestion du profil' },
    { name: 'Transporteurs',description: 'Consultation des transporteurs' },
    { name: 'Commandes',    description: 'Gestion des commandes' },
    { name: 'Rendez-vous',  description: 'Planification des rendez-vous' },
    { name: 'Destinations', description: 'Gestion des destinations' },
    { name: 'Admin',        description: 'Endpoints réservés aux administrateurs' },
    { name: 'Système',      description: 'Health check' },
  ],
};
