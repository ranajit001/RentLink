import mongoose from 'mongoose';
import PropertyModel from '../../models/Property.js';
import UserModel from '../../models/User.js';

//  Get properties assigned to current tenant
export const rentedproperties = async (req, res) => {

  try {
    const properties = await PropertyModel.find({ tenantIds: new mongoose.Types.ObjectId(req.user.id) })
                              .populate('landlordId' ,'-password -assignedProperties')
    res.json({ success: true, properties });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};



export const rentApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!id || !userId) {
      return res.status(400).json({ message: 'User ID and Property ID are required' });
    }

    // Check if the user is already a tenant
    const alreadyTenant = await PropertyModel.findOne({
      _id: id,
      tenantIds: new mongoose.Types.ObjectId(userId)
    });

    if (alreadyTenant) {
      return res.status(401).json({ message: 'User already rented the property' });
    }
    // Check if the user is  in pending
    const alreadyPending = await PropertyModel.findOne({
      _id: id,
      pending: new mongoose.Types.ObjectId(userId)
    });

    if (alreadyPending) {
      return res.status(409).json({ message: 'User already applied and is pending approval' });
    }

    // The landlord already invited this user, so they only need to accept
    const alreadyInvited = await PropertyModel.findOne({
      _id: id,
      invited: new mongoose.Types.ObjectId(userId)
    });

    if (alreadyInvited) {
      return res.status(409).json({ message: 'The landlord has already invited you. Accept it from Applications status' });
    }

    // Add to pending array 
    await PropertyModel.updateOne(
      { _id: id },
      { $addToSet: { pending: new mongoose.Types.ObjectId(userId) } }
    );

    return res.status(201).json({ message: 'Applied successfully' });

  } catch (err) {
    console.error('Error in rentApplication:', err);
    res.status(500).json({ message: err.message });
  }
};



// Tenant accepts or rejects a landlord's invitation
export const respondToInvitation = async (req, res) => {
  try {
    const { propertyId, action } = req.body;

    if (!mongoose.isValidObjectId(propertyId) || !['accept', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Provide valid propertyId and action (accept or reject)' });
    }

    const userId = new mongoose.Types.ObjectId(req.user.id);

    const update = action === 'accept'
      ? { $pull: { invited: userId, pending: userId, rejected: userId }, $addToSet: { tenantIds: userId } }
      : { $pull: { invited: userId } };

    // Matching on invited means only an invited tenant can accept
    const property = await PropertyModel.findOneAndUpdate({ _id: propertyId, invited: userId }, update);
    if (!property) return res.status(404).json({ message: 'Invitation not found' });

    if (action === 'accept') {
      await UserModel.updateOne({ _id: userId }, { $addToSet: { assignedProperties: property._id } });
    }

    res.status(200).json({ message: `Invitation ${action}ed successfully` });
  } catch (err) {
    console.error('Error in respondToInvitation:', err);
    res.status(500).json({ message: err.message });
  }
};



export const propertiesWhreGotrejewctedOrApplied = async (req,res) => { //console.log('hiiiiiiiiiiii');

    try {
        // console.log('comming');
          const userId = new mongoose.Types.ObjectId(req.user.id);
          const[rejected,pending,invited]= await Promise.all([
            (PropertyModel.find({ rejected: userId }).populate('landlordId' ,'-password -assignedProperties')),
            (PropertyModel.find({  pending: userId }).populate('landlordId' ,'-password -assignedProperties')),
            (PropertyModel.find({  invited: userId }).populate('landlordId' ,'-password -assignedProperties')),
          ]);
          // console.log(pending,rejected);
          
    res.json({ success: true, properties:{rejected,pending,invited} });

    } catch (error) {
      console.log(error);
      
       res.status(500).json({ message: error.message });
    }
}
