// Serialized by Chrome and executed inside the user's existing Smartschool tab.
export async function smartschoolRpc(method, params, teacher) {
  try {
    if (!/^https:$/.test(location.protocol) || !/(^|\.)smartschool\.(be|nl)$/.test(location.hostname)) {
      throw new Error('Open eerst je aangemelde Smartschool-tab en klik daar op de extensie.');
    }
    if (!['getSessionUser', 'getNavigation', 'init', 'getEvaluations', 'getReportsResults'].includes(method)) {
      throw new Error('Deze Smartschool-aanvraag is niet toegestaan.');
    }
    const body = new URLSearchParams({
      rpc_method: method,
      rpc_params: JSON.stringify(params),
      rpc_requestType: 'requestData',
      rpc_sessionobj: JSON.stringify({ requestSource: 'skore-web', client_epoch: Math.floor(Date.now() / 1000), ...(teacher ? { teacher, restriction: 0 } : {}) })
    });
    const response = await fetch('/modules/Skore/backend/gradebook/rpc.php', {
      method: 'POST', credentials: 'same-origin', body, signal: AbortSignal.timeout(25000)
    });
    if (!response.ok) throw new Error(`Smartschool antwoordt met HTTP ${response.status}.`);
    let data;
    try { data = await response.json(); } catch { throw new Error('Je sessie is verlopen of Skore is niet beschikbaar. Meld je opnieuw aan en open het puntenboek.'); }
    if (data.error || data.session === 0 || data.session === false || !Object.hasOwn(data, 'result')) {
      throw new Error('Smartschool weigerde de aanvraag. Controleer je sessie en toegang tot Skore.');
    }
    // Only pass evaluation headers and pupil score cells, excluding aggregates and other metadata.
    const result = method === 'getEvaluations' ? {
      head: data.result?.head,
      details: { stream: (data.result?.details?.stream ?? [])
        .filter(cell => /^pupil_/.test(cell?.r))
        .map(({ r, c, v }) => ({ r, c, v })) }
    } : data.result;
    return { ok: true, result, origin: location.origin };
  } catch (error) { return { ok: false, error: error.message }; }
}
