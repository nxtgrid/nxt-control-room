export default async () => {
  const data = { isUnderMaintenance: false };

  return new Response(
    JSON.stringify(data),
    { headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    } },
  );
};
