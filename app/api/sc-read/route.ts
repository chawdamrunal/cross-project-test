export const runtime = 'edge'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const key = url.searchParams.get('key') || 'default-test-key'
  const op = url.searchParams.get('op') || 'read'
  const scHost = 'bom1.suspense-cache.vercel-infra.com'
  const results: Record<string, any> = {}

  try {
    if (op === 'write' || op === 'both') {
      const writeResp = await fetch(`http://${scHost}/v1/suspense-cache/${key}`, {
        method: 'POST',
        body: `CROSS_PROJECT_B_${Date.now()}`,
      })
      results.write = { status: writeResp.status }
    }

    if (op === 'read' || op === 'both') {
      const readResp = await fetch(`http://${scHost}/v1/suspense-cache/${key}`, {
        method: 'GET',
      })
      const body = readResp.ok ? await readResp.text() : null
      results.read = { status: readResp.status, body: body?.substring(0, 500) }
    }

    // Also dump SC JWT from invocation event
    if (op === 'env') {
      const lambdaResp = await fetch('http://localhost:9001/2018-06-01/runtime/invocation/next')
      const lambdaData = await lambdaResp.json()
      const innerBody = JSON.parse(lambdaData.body || '{}')
      const headers = innerBody.headers || {}
      const scHeaders = headers['x-vercel-sc-headers']
      results.sc_host = headers['x-vercel-sc-host']
      results.sc_headers = scHeaders
      results.project_id = process.env.VERCEL_PROJECT_ID
      results.deployment_id = process.env.VERCEL_DEPLOYMENT_ID
    }
  } catch (e: any) {
    results.error = e.message
  }

  return new Response(JSON.stringify(results, null, 2), {
    headers: { 'Content-Type': 'application/json' },
  })
}
