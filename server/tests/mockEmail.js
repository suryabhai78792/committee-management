export class MockEmailProvider{
    realm='synthetic';
    testOnly=true;
    messages=[];
    async deliver(message){
        if(process.env.NODE_ENV==='production')throw Error('Disabled');
        this.messages.push(message);
    }
    last(to,purpose){
        return this.messages.findLast(m=>m.to===to&&m.purpose===purpose)?.token;
    }
}
