const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();

// ======== CONFIGURAÇÕES GERAIS ========
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// ======== ROTA PADRÃO ("/") ========
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'LAB10', 'CadastroUsuario.html'));
});


// ======== CONEXÃO COM MONGODB ========
const uri = 'mongodb+srv://gustavobarsil:barbosa2202@cluster0.ipnwv3x.mongodb.net/?appName=Cluster0';

MongoClient.connect(uri)
    .then(client => {
        console.log('✅ Conectado ao MongoDB');

        // ======== LAB10 - CONCESSIONÁRIA ========
        const db10 = client.db('concessionaria_bd');
        const usuarios10 = db10.collection('usuarios');
        const carros10 = db10.collection('carros');

        // Página inicial
        app.get('/lab10', (req, res) => {
            res.sendFile(path.join(__dirname, 'public', 'LAB10', 'GerenciarCarros.html'));
        });

        // ---------- Usuários ----------
        app.get('/lab10/cadastrar_usuario', (req, res) => {
            res.sendFile(path.join(__dirname, 'public', 'LAB10', 'CadastroUsuario.html'));
        });

        app.post('/lab10/cadastrar_usuario', async (req, res) => {
            const { nome, login, senha } = req.body;
            try {
                await usuarios10.insertOne({ nome, login, senha });
                res.render('resposta_lab10', { mensagem: 'Usuário cadastrado com sucesso!' });
            } catch (err) {
                console.error(err);
                res.render('resposta_lab10', { mensagem: 'Erro ao cadastrar usuário.' });
            }
        });

        app.get('/lab10/login', (req, res) => {
            res.sendFile(path.join(__dirname, 'public', 'LAB10', 'Login.html'));
        });

        app.post('/lab10/login', async (req, res) => {
            const { login, senha } = req.body;
            const user = await usuarios10.findOne({ login, senha });
            if (user) {
                res.render('resposta_lab10', { mensagem: `Bem-vindo, ${user.nome}!` });
            } else {
                res.render('resposta_lab10', { mensagem: 'Usuário ou senha inválidos.' });
            }
        });

        // ---------- Carros ----------
        app.get('/lab10/carros', async (req, res) => {
            const lista = await carros10.find().toArray();
            res.render('carros', { carros: lista });
        });

        app.get('/lab10/gerenciar_carros', async (req, res) => {
            const lista = await carros10.find().toArray();
            res.render('gerenciar_carros', { carros: lista });
        });

        app.post('/lab10/cadastrar_carro', async (req, res) => {
            const { marca, modelo, ano, qtde_disponivel } = req.body;
            try {
                await carros10.insertOne({
                    marca,
                    modelo,
                    ano: parseInt(ano),
                    qtde_disponivel: parseInt(qtde_disponivel)
                });
                res.redirect('/lab10/gerenciar_carros');
            } catch (err) {
                console.error(err);
                res.render('resposta_lab10', { mensagem: 'Erro ao cadastrar carro.' });
            }
        });

        // Página de edição de carro
        app.get('/lab10/editar_carro/:id', async (req, res) => {
            const { id } = req.params;
            const carro = await carros10.findOne({ _id: new ObjectId(id) });

            if (!carro) {
                return res.render('resposta_lab10', { mensagem: 'Carro não encontrado.' });
            }

            res.render('editar_carro', { carro });
        });


        app.post('/lab10/atualizar_carro/:id', async (req, res) => {
            const { id } = req.params;
            const { marca, modelo, ano, qtde_disponivel } = req.body;
            await carros10.updateOne(
                { _id: new ObjectId(id) },
                { $set: { marca, modelo, ano: parseInt(ano), qtde_disponivel: parseInt(qtde_disponivel) } }
            );
            res.redirect('/lab10/gerenciar_carros');
        });

        app.get('/lab10/remover_carro/:id', async (req, res) => {
            const { id } = req.params;
            await carros10.deleteOne({ _id: new ObjectId(id) });
            res.redirect('/lab10/gerenciar_carros');
        });

        app.get('/lab10/vender/:id', async (req, res) => {
            const { id } = req.params;
            const carro = await carros10.findOne({ _id: new ObjectId(id) });

            if (!carro) {
                return res.render('resposta_lab10', { mensagem: 'Carro não encontrado.' });
            }

            if (carro.qtde_disponivel <= 0) {
                return res.render('resposta_lab10', { mensagem: 'Esgotado!' });
            }

            await carros10.updateOne(
                { _id: new ObjectId(id) },
                { $inc: { qtde_disponivel: -1 } }
            );

            const novo = await carros10.findOne({ _id: new ObjectId(id) });
            const msg = novo.qtde_disponivel === 0 ? 'Esgotado!' : 'Venda registrada!';
            res.render('resposta_lab10', { mensagem: msg });
        });
    })
    .catch(err => console.error('❌ Erro ao conectar no MongoDB:', err));

// ======== SERVIDOR ========
const PORT = 1600;
app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}/`);
});
