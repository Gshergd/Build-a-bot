const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const http=require('node:http')
const {EventEmitter,once}=require('node:events')
const generator=fs.readFileSync(require.resolve('../dist/generator.js'),'utf8')
function build(){
  const context=vm.createContext({})
  vm.runInContext(generator,context)
  return context.generate({name:'HTTP test',flows:{},machines:[]})
}
function launch(env){
  const files=build()
  let client,server
  class Client extends EventEmitter{
    constructor(){
      super()
      client=this
      this.user={tag:'Test'}
      this.application={commands:{set:async()=>{}}}
    }
    isReady(){return this.connected}
    login(){this.loggedIn=true}
  }
  const modules={
    'discord.js':{Client,GatewayIntentBits:{Guilds:1}},
    'node:http':{createServer(handler){
      server=http.createServer(handler)
      const listen=server.listen.bind(server)
      server.listen=(port,host,cb)=>{
        assert.equal(host,'0.0.0.0')
        assert.equal(port,Number(env.PORT||10000))
        return listen(0,'127.0.0.1',cb)
      }
      return server
    }},
    './machines.json':JSON.parse(files['machines.json']),
    './machine.js':()=>[]
  }
  vm.runInNewContext(files['index.js'],{require:k=>modules[k],process:{env:{DISCORD_TOKEN:'test',...env}},console:{log(){}}})
  assert.ok(client.loggedIn)
  return {server,client}
}
test('workers do not need a listener',()=>{
  assert.equal(launch({}).server,undefined)
  assert.throws(()=>launch({PORT:'abc'}),/PORT/)
})
for(const env of [{PORT:'18329'},{RENDER_SERVICE_TYPE:'web'}]){
  test('HTTP readiness '+JSON.stringify(env),async t=>{
    const {server,client}=launch(env)
    t.after(()=>server.close())
    await once(server,'listening')
    const request=(path,method='GET')=>fetch('http://127.0.0.1:'+server.address().port+path,{method})
    assert.equal((await request('/health')).status,503)
    client.connected=true
    assert.equal((await request('/health')).status,503)
    client.emit('clientReady')
    for(const path of ['/','/health','/healthz?check=1']){
      const r=await request(path)
      assert.equal(r.status,200)
      assert.deepEqual(await r.json(),{ready:true})
    }
    assert.equal((await request('/health','HEAD')).status,200)
    assert.equal((await request('/health','POST')).status,405)
    assert.equal((await request('/.env')).status,404)
    client.connected=false
    assert.equal((await request('/health')).status,503)
  })
}
