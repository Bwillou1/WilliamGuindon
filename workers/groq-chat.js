/**
 * Route historique retirée. Ce Worker ne contacte plus aucun fournisseur IA.
 * Conserver une réponse 410 empêche les anciennes pages en cache de réactiver le relais.
 */
export default {
  async fetch() {
    return new Response(JSON.stringify({ error: 'Cette route IA a été retirée. Rechargez le site pour utiliser le traitement direct.' }), {
      status: 410,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }
};
