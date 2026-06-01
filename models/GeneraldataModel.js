const db = require('../config/db');
const Sequelize = db.sequelize;
const Op = Sequelize.Op;
const Generaldata = Sequelize.import('../schema/generaldata');
const Generalconfig = Sequelize.import('../schema/generalconfig');
const Menu = Sequelize.import('../schema/menu');

Generaldata.sync({ force: false });

class GeneraldataModel {
  /**
   * 创建数据
   * @param data 创建数据的参数
   * @returns {Promise<void>}
   */
  static async create(data) {
    return await Generaldata.create(data)
  }

  /**
   * 更新数据数据
   * @param id 数据ID
   * @param data 数据更新的属性参数
   */
  static async update(id, data) {
    return await Generaldata.update(data, {
      where: {
        id
      }
    });
  }

  /**
   * 获取数据列表
   * @returns {Promise<*>}
   */
  static async list(params) {
    let ret = null;
    let exclude = ['is_del']
    let { page = 1, menu_id, name, selectField, inputValue } = params;
    let menu = null, menuId = '';

    // 如果传递了name，则先通过name匹配到menu_id
    if (name) {
      menu = await Menu.findOne({
        where: {
          name: name,
          is_del: 0
        }
      });
      if (menu) {
        menuId = menu.id;
      } else {
        return {
          code: 200,
          data: []
        }
      }
    }

    // 处理查询字段
    const getSelectWhere = () => {
      const whereObj = { is_del: 0 }
      const boforeWhere = {
        menu_id: menuId || menu_id
      }
      Object.keys(boforeWhere).forEach(item => {
        if (boforeWhere[item]) {
          whereObj[item] = boforeWhere[item]
        }
      })

      return whereObj
    }

    const where = getSelectWhere()
    if (selectField) {
      where[selectField] = {
        [Op.like]: inputValue ? ('%' + inputValue + '%') : ''
      }
    }
    ret = await Generaldata.findAndCountAll({
      limit: 10,//每页10条
      offset: (page - 1) * 10,
      'order': [
        ['id']
      ],
      where,
      attributes: { exclude: exclude }
    });

    return {
      code: 200,
      data: ret.rows,
      meta: {
        current_page: parseInt(page),
        per_page: 10,
        count: ret.count,
        total: ret.count,
        total_pages: Math.ceil(ret.count / 10),
      }
    }
  }

  /**
   * 获取真实数据 --- 列表
   * @returns {Promise<*>}
   */
  static async realList(params) {
    let ret = null;
    let exclude = ['is_del']
    let { name, data_code, select_type = 1, selectField, inputValue } = params;

    // 只校验 name 必须传，data_code 变成可选
    if (!name) {
      return null;
    }

    // 先通过name匹配到menu_id
    const menu = await Menu.findOne({
      where: {
        name: name,
        is_del: 0
      }
    });

    if (!menu) {
      return null;
    }

    const menu_id = menu.id;

    // 处理查询字段 —— 核心修改点
    const getSelectWhere = () => {
      const whereObj = { is_del: 0 }
      const boforeWhere = {
        menu_id,
        data_code // 现在是可选条件
      }
      Object.keys(boforeWhere).forEach(item => {
        // 只有值存在时才加入查询条件
        if (boforeWhere[item] !== undefined && boforeWhere[item] !== null && boforeWhere[item] !== '') {
          whereObj[item] = boforeWhere[item]
        }
      })

      return whereObj
    }

    const where = getSelectWhere()
    if (selectField) {
      where[selectField] = {
        [Op.like]: inputValue ? ('%' + inputValue + '%') : ''
      }
    }

    // 核心修改：findOne 改成 findAll，获取全部数据
    ret = await Generaldata.findAll({
      where,
      attributes: { exclude: exclude }
    });

    // 如果没有数据，返回空数组
    if (!ret || ret.length === 0) {
      return []
    }

    //获取配置选项
    let fields = []
    const configList = await GeneraldataModel.configlist({ menu_id })
    const data = configList?.data?.[0]?.dataValues
    Object.keys(data).forEach(item => {
      if (item.includes('c_')) {
        const index = select_type == 1 ? 1 : 0
        const field = data[item]?.split('`')?.[0]?.split(';')?.[0]?.split(',')?.[index]
        fields[`${item.replace('c_', 'data')}`] = field
      }
    })

    // 因为是数组，需要循环处理每一条数据
    ret.forEach(item => {
      Object.keys(item).forEach(key => {
        if (key.includes('data')) {
          Object.keys(item[key]).forEach(ite => {
            if (item[key][ite] == '0') {
              delete item[key][ite]
            }
            if (fields.hasOwnProperty(ite)) {
              item[key][fields[ite]] = item[key][ite]
              delete item[key][ite]
            }
          })
        }
      })
    })

    return ret
  }

  /**
   * 获取真实数据 --- 详情
   * @returns {Promise<*>}
   */
  static async realInfo(params) {
    let ret = null;
    let exclude = ['is_del']
    let { name, data_code, select_type = 1 } = params;

    if (!name || !data_code) {
      return null;
    }

    // 先通过name匹配到menu_id
    const menu = await Menu.findOne({
      where: {
        name: name,
        is_del: 0
      }
    });

    if (!menu) {
      return null;
    }

    const menu_id = menu.id;

    // 处理查询字段
    const getSelectWhere = () => {
      const whereObj = { is_del: 0 }
      const boforeWhere = {
        menu_id,
        data_code
      }
      Object.keys(boforeWhere).forEach(item => {
        if (boforeWhere[item]) {
          whereObj[item] = boforeWhere[item]
        }
      })

      return whereObj
    }

    const where = getSelectWhere()

    ret = await Generaldata.findOne({
      where,
      attributes: { exclude: exclude }
    });

    // 如果ret不存在，返回空
    if (!ret) {
      return null
    }

    //获取配置选项
    let fields = []
    const configList = await GeneraldataModel.configlist({ menu_id })
    const data = configList?.data?.[0]?.dataValues
    Object.keys(data).forEach(item => {
      if (item.includes('c_')) {
        const index = select_type == 1 ? 1 : 0
        const field = data[item]?.split('`')?.[0]?.split(';')?.[0]?.split(',')?.[index]
        fields[`${item.replace('c_', 'data')}`] = field
      }
    })

    Object.keys(ret).forEach(key => {
      if (key.includes('data')) {
        Object.keys(ret[key]).forEach(ite => {
          if (ret[key][ite] == '0') {
            delete ret[key][ite]
          }
          if (fields.hasOwnProperty(ite)) {
            ret[key][fields[ite]] = ret[key][ite]
            delete ret[key][ite]
          }
        })

      }
    })

    return ret
  }
  
  /**
   * 获取配置列表
   * @returns {Promise<*>}
   */
  static async configlist(params) {
    let ret = null;
    let exclude = ['is_del']
    let { page = 1, menu_id } = params;

    // 处理查询字段
    const getSelectWhere = () => {
      const whereObj = { is_del: 0 }
      const boforeWhere = {
        menu_id,
      }
      Object.keys(boforeWhere).forEach(item => {
        if (boforeWhere[item]) {
          whereObj[item] = boforeWhere[item]
        }
      })
      return whereObj
    }

    const where = getSelectWhere()
    ret = await Generalconfig.findAndCountAll({
      limit: 10,//每页10条
      offset: (page - 1) * 10,
      'order': [
        ['id']
      ],
      where,
      attributes: { exclude: exclude }
    });

    return {
      code: 200,
      data: ret.rows,
      meta: {
        current_page: parseInt(page),
        per_page: 10,
        count: ret.count,
        total: ret.count,
        total_pages: Math.ceil(ret.count / 10),
      }
    }
  }


  /**
   * 获取数据详情数据
   * @param id  数据ID
   * @returns {Promise<Model>}
   */
  static async detail(id) {
    return await Generaldata.findOne({
      where: {
        id,
        is_del: 0
      },
      attributes: { exclude: ['is_del'] }
    })
  }

  /**
   * 软删除数据（隐藏数据）
   * @param id 数据ID
   * @param data 数据ID
   */
  static async delete(id, data) {
    return await Generaldata.update(data, {
      where: {
        id,
      },
      fields: ['is_del']
    })
  }

  /**
   * 批量软删除数据（隐藏数据）
   * @param id 数据ID
   * @param data 数据ID
   */
  static async deletes(ids, data) {
    return await Generaldata.update(data, {
      where: {
        id: {
          [Op.in]: ids
        }
      },
      fields: ['is_del']
    })
  }
}

module.exports = GeneraldataModel
