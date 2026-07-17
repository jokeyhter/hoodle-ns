import { Body, Controller, Post } from '@nestjs/common';

/**
 * Thin EVM JSON-RPC proxy. The browser talks to /api/rpc (same origin),
 * we forward to a reliable Robinhood Chain / L2 RPC server-side so any API
 * key never ships to the client and transactions actually land / confirm.
 */
const UPSTREAM = process.env.ROBINHOOD_RPC || 'https://arb1.arbitrum.io/rpc';

@Controller('rpc')
export class RpcController {
  @Post()
  async proxy(@Body() body: unknown): Promise<unknown> {
    const res = await fetch(UPSTREAM, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json();
  }
}
